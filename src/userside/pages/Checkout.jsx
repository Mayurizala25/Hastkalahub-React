import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { authAPI, userAPI } from '../../api';
import shopStorage from '../../services/shopStorage';
import '../styles/Checkout.css';

const Checkout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  // ═════════════════════════════════════════════════════════════
  // STATE
  // ═════════════════════════════════════════════════════════════
  
  // Get items from location.state or fallback to the persisted cart
  const items = Array.isArray(location.state?.items) && location.state.items.length
    ? location.state.items
    : shopStorage.getCart();
  
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(true);
  const [validationError, setValidationError] = useState('');
  const [step, setStep] = useState(1); // 1 = Address, 2 = Payment, 3 = Success
  
  // Address form
  const [address, setAddress] = useState({
    fullName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zip: '',
  });

  // Payment method is COD only
  const [paymentMethod, setPaymentMethod] = useState('cod');

  // Success
  const [successOrder, setSuccessOrder] = useState(null);

  // ═════════════════════════════════════════════════════════════
  // CALCULATIONS
  // ═════════════════════════════════════════════════════════════

  const safeItems = Array.isArray(items) ? items : [];
  
  const subtotal = safeItems.reduce((total, item) => {
    const price = Number(item.product?.price || item.price || 0);
    const qty = Number(item.quantity || 1);
    return total + (price * qty);
  }, 0);

  const shipping = subtotal >= 2000 ? 0 : 99;
  const tax = 0; // No tax for now
  const total = subtotal + shipping + tax;

  // Validate stock on mount and after items change
  useEffect(() => {
    const validateStock = async () => {
      setValidating(true);
      try {
        // Check if all products are still available and have sufficient stock
        for (const item of safeItems) {
          const productId = item.product?._id || item.productId;
          if (!productId) continue;

          try {
            const response = await userAPI.getProductDetails(productId);
            const product = response.data?.data;
            
            if (!product) {
              setValidationError(t('checkout.productNotFound', `Product ${item.product?.title || 'Unknown'} no longer exists`));
              return;
            }

            if (product.approvalStatus !== 'approved' || !product.isActive) {
              setValidationError(t('checkout.productUnavailable', `Product ${product.title} is no longer available`));
              return;
            }

            if (Number(product.stock || 0) < Number(item.quantity || 1)) {
              setValidationError(t('checkout.insufficientStock', `Only ${product.stock} of ${product.title} available`));
              return;
            }
          } catch (err) {
            console.error('Stock validation error:', err);
            setValidationError(t('checkout.validationFailed', 'Unable to validate product availability'));
            return;
          }
        }

        setValidationError('');
      } finally {
        setValidating(false);
      }
    };

    if (safeItems.length > 0 && step !== 3) {
      validateStock();
    } else if (safeItems.length === 0) {
      setValidating(false);
    }
  }, [safeItems, step, t]);

  useEffect(() => {
    let mounted = true;

    const fillFromProfile = async () => {
      try {
        const response = await authAPI.getProfile();
        const profile = response.data?.data || {};
        if (!mounted) return;
        setAddress((prev) => ({
          ...prev,
          fullName: prev.fullName || profile.fullName || profile.name || '',
          phone: prev.phone || profile.phone || '',
          street: prev.street || profile.address || '',
          city: prev.city || profile.city || '',
          state: prev.state || profile.state || '',
          zip: prev.zip || profile.zip || '',
        }));
      } catch {
        // Leave the form editable if profile lookup fails.
      }
    };

    fillFromProfile();

    return () => {
      mounted = false;
    };
  }, []);

  // ═════════════════════════════════════════════════════════════
  // FORM HANDLERS
  // ═════════════════════════════════════════════════════════════

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setAddress((prev) => ({ ...prev, [name]: value }));
  };

  const isAddressValid = () => {
    return (
      address.fullName.trim() &&
      address.phone.trim() &&
      address.street.trim() &&
      address.city.trim() &&
      address.state.trim() &&
      address.zip.trim()
    );
  };

  const handleContinueToPayment = () => {
    if (!isAddressValid()) {
      toast.error(t('checkout.fillAllFields', 'Please fill in all address fields'));
      return;
    }
    setStep(2);
  };

  const handleBackToAddress = () => {
    setStep(1);
  };

  const handlePlaceOrder = async () => {
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setLoading(true);
    try {
      const orderPayload = {
        items: safeItems.map((item) => ({
          productId: item.product?._id || item.productId || item._id,
          quantity: Number(item.quantity || 1),
        })),
        paymentMethod: 'cod',
        shippingAddress: {
          fullName: address.fullName.trim(),
          phone: address.phone.trim(),
          address: address.street.trim(),
          city: address.city.trim(),
          state: address.state.trim(),
          zip: address.zip.trim(),
        },
        totalAmount: total,
      };

      const response = await userAPI.checkout(orderPayload);
      const orders = response.data?.orders || response.data?.data || [];
      const firstOrder = Array.isArray(orders) ? orders[0] : orders;

      // Clear cart
      shopStorage.clearCart();

      // Set success state
      setSuccessOrder({
        count: Array.isArray(orders) ? orders.length : 1,
        orderId: firstOrder?.orderNumber || firstOrder?._id || `ORD-${Date.now()}`,
        totalAmount: total,
      });
      setStep(3);

      const msg = Array.isArray(orders) && orders.length > 1 
        ? t('checkout.multiOrdersPlaced', `Successfully placed ${orders.length} separate orders for each artist! 🎉`)
        : t('checkout.orderPlaced', 'Order placed successfully! 🎉');
      
      toast.success(msg, { duration: 6000 });
    } catch (error) {
      console.error('Order failed:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to place order';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // ═════════════════════════════════════════════════════════════
  // RENDER STATES
  // ═════════════════════════════════════════════════════════════

  // Show validation loading
  if (validating) {
    return (
      <div className="checkout-page">
        <div className="co-wrap">
          <div className="co-empty">
            <div className="empty-icon">⏳</div>
            <h2>{t('checkout.validating', 'Validating cart...')}</h2>
            <p>{t('checkout.checkingAvailability', 'Checking product availability and stock...')}</p>
          </div>
        </div>
      </div>
    );
  }

  // 1️⃣ NO ITEMS - Show empty state
  if (safeItems.length === 0 && step !== 3) {
    return (
      <div className="checkout-page">
        <div className="co-wrap">
          <div className="co-empty">
            <div className="empty-icon">🛒</div>
            <h2>{t('checkout.emptyCart', 'Your cart is empty')}</h2>
            <p>{t('checkout.addItemsFirst', 'Add some products before checking out.')}</p>
            <button 
              className="co-btn co-btn--primary"
              onClick={() => navigate('/products')}
            >
              {t('checkout.continueShopping', 'Continue Shopping')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Show validation error
  if (validationError) {
    return (
      <div className="checkout-page">
        <div className="co-wrap">
          <div className="co-empty">
            <div className="empty-icon">❌</div>
            <h2>{t('checkout.cartUnavailable', 'Cart Unavailable')}</h2>
            <p>{validationError}</p>
            <button 
              className="co-btn co-btn--primary"
              onClick={() => navigate('/cart')}
            >
              {t('checkout.backToCart', 'Back to Cart')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3️⃣ SUCCESS STATE - Order confirmed
  if (step === 3 && successOrder) {
    return (
      <div className="checkout-page">
        <div className="co-wrap">
          <div className="co-success">
            <div className="success-icon">🎉</div>
            <h1>{t('checkout.orderConfirmed', 'Order Confirmed!')}</h1>
            <p>{t('checkout.thankYou', 'Thank you for your order.')}</p>
            <div className="order-id">
              {successOrder.count > 1 
                ? `${t('checkout.multipleOrders', 'Orders Placed')}: ${successOrder.count} shipments`
                : `${t('checkout.orderId', 'Order ID')}: ${successOrder.orderId}`}
            </div>
            <div className="success-actions">
              <button 
                className="co-btn co-btn--primary"
                onClick={() => navigate('/orders')}
              >
                {t('checkout.viewOrders', 'View My Orders')}
              </button>
              <button 
                className="co-btn co-btn--ghost"
                onClick={() => navigate('/products')}
              >
                {t('checkout.continueShopping', 'Continue Shopping')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════
  // MAIN CHECKOUT FORM
  // ═════════════════════════════════════════════════════════════

  return (
    <div className="checkout-page">
      <div className="co-wrap">
        {/* Step Indicator */}
        <div className="co-steps">
          <div className={`co-step ${step >= 1 ? 'co-step--active' : ''}`}>
            <span className="co-step-num">1</span>
            <span className="co-step-label">{t('checkout.address', 'Address')}</span>
          </div>
          <div className={`co-step ${step >= 2 ? 'co-step--active' : ''}`}>
            <span className="co-step-num">2</span>
            <span className="co-step-label">{t('checkout.payment', 'Payment')}</span>
          </div>
        </div>

        <div className="co-layout">
          {/* LEFT: Form */}
          <div className="co-main">
            {/* ── STEP 1: Address ── */}
            {step === 1 && (
              <div className="co-card">
                <h2>{t('checkout.shippingAddress', 'Shipping Address')}</h2>
                <form className="co-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label>{t('checkout.fullName', 'Full Name')} *</label>
                      <input
                        type="text"
                        name="fullName"
                        value={address.fullName}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterFullName', 'John Doe')}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>{t('checkout.phone', 'Phone')} *</label>
                      <input
                        type="tel"
                        name="phone"
                        value={address.phone}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterPhone', '+91 98765 43210')}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>{t('checkout.street', 'Street Address')} *</label>
                    <input
                      type="text"
                      name="street"
                      value={address.street}
                      onChange={handleAddressChange}
                      placeholder={t('checkout.enterStreet', '123 Main Street')}
                      required
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>{t('checkout.city', 'City')} *</label>
                      <input
                        type="text"
                        name="city"
                        value={address.city}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterCity', 'Ahmedabad')}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>{t('checkout.state', 'State')} *</label>
                      <input
                        type="text"
                        name="state"
                        value={address.state}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterState', 'Gujarat')}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>{t('checkout.zip', 'Zip Code')} *</label>
                      <input
                        type="text"
                        name="zip"
                        value={address.zip}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterZip', '380001')}
                        required
                      />
                    </div>
                  </div>

                  <div className="co-btn-row">
                    <button 
                      type="button"
                      className="co-btn co-btn--ghost"
                      onClick={() => navigate('/cart')}
                    >
                      {t('checkout.back', 'Back')}
                    </button>
                    <button 
                      type="button"
                      className="co-btn co-btn--primary"
                      onClick={handleContinueToPayment}
                    >
                      {t('checkout.continueToPayment', 'Continue to Payment')}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ── STEP 2: Payment ── */}
            {step === 2 && (
              <div className="co-card">
                <h2>{t('checkout.selectPayment', 'Select Payment Method')}</h2>
                <div className="payment-options">
                  <label className={`payment-option ${paymentMethod === 'cod' ? 'payment-option--selected' : ''}`}>
                    <input
                      type="radio"
                      name="payment"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span className="payment-icon">💵</span>
                    <span className="payment-label">{t('checkout.cashOnDelivery', 'Cash on Delivery')}</span>
                  </label>
                </div>

                <div className="co-btn-row">
                  <button 
                    type="button"
                    className="co-btn co-btn--ghost"
                    onClick={handleBackToAddress}
                  >
                    {t('checkout.back', 'Back')}
                  </button>
                  <button 
                    type="button"
                    className="co-btn co-btn--primary"
                    onClick={handlePlaceOrder}
                    disabled={loading}
                  >
                    {loading ? '🔄 ' + t('checkout.processing', 'Processing...') : t('checkout.placeOrder', 'Place Order')}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Order Summary */}
          <aside className="co-sidebar">
            <div className="co-card">
              <h3>{t('checkout.orderSummary', 'Order Summary')}</h3>
              
              <div className="co-items">
                {safeItems.map((item, idx) => (
                  <div key={idx} className="co-item">
                    <span className="co-item-emoji">📦</span>
                    <div className="co-item-details">
                      <span className="co-item-name">{item.product?.title || item.title || 'Product'}</span>
                      <span className="co-item-qty">Qty: {item.quantity || 1}</span>
                    </div>
                    <span className="co-item-price">
                      ₹{(Number(item.product?.price || item.price || 0) * Number(item.quantity || 1)).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              <div className="co-summary-divider" />

              <div className="co-total-row">
                <span>{t('checkout.subtotal', 'Subtotal')}</span>
                <span>₹{subtotal.toLocaleString()}</span>
              </div>

              <div className="co-total-row">
                <span>{t('checkout.shipping', 'Shipping')}</span>
                <span style={{ color: '#3a8a3a' }}>{shipping === 0 ? t('checkout.free', 'FREE') : `₹${shipping}`}</span>
              </div>

              <div className="co-total-row co-grand">
                <span>{t('checkout.total', 'Total')}</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
