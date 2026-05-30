import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import shopStorage from '../../services/shopStorage';
import '../styles/Checkout.css';

const Checkout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  // ═════════════════════════════════════════════════════════════
  // STATE
  // ═════════════════════════════════════════════════════════════
  
  // Get items from location.state or fallback to empty array
  const items = location.state?.items || [];
  
  const [loading, setLoading] = useState(false);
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

  // Payment method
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

  const shipping = 0; // FREE
  const tax = 0; // No tax for now
  const total = subtotal + shipping + tax;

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
    setLoading(true);
    try {
      // Simple order placement (mock for now)
      const orderData = {
        items: safeItems,
        address,
        paymentMethod,
        total,
        timestamp: new Date().toISOString(),
        orderId: `ORD-${Date.now()}`,
      };

      // Log for debugging
      console.log('Order placed:', orderData);

      // Clear cart
      shopStorage.clearCart();

      // Set success state
      setSuccessOrder(orderData);
      setStep(3);

      toast.success(t('checkout.orderPlaced', 'Order placed successfully!'));
    } catch (error) {
      console.error('Order failed:', error);
      toast.error(t('checkout.orderFailed', 'Failed to place order. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  // ═════════════════════════════════════════════════════════════
  // RENDER STATES
  // ═════════════════════════════════════════════════════════════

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
              {t('checkout.orderId', 'Order ID')}: <strong>{successOrder.orderId}</strong>
            </div>
            <div className="success-actions">
              <button 
                className="co-btn co-btn--primary"
                onClick={() => navigate('/dashboard')}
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
                      <label>{t('checkout.fullName', 'Full Name')}</label>
                      <input
                        type="text"
                        name="fullName"
                        value={address.fullName}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterFullName', 'John Doe')}
                      />
                    </div>
                    <div className="form-group">
                      <label>{t('checkout.phone', 'Phone')}</label>
                      <input
                        type="tel"
                        name="phone"
                        value={address.phone}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterPhone', '+91 98765 43210')}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>{t('checkout.street', 'Street Address')}</label>
                    <input
                      type="text"
                      name="street"
                      value={address.street}
                      onChange={handleAddressChange}
                      placeholder={t('checkout.enterStreet', '123 Main Street')}
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>{t('checkout.city', 'City')}</label>
                      <input
                        type="text"
                        name="city"
                        value={address.city}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterCity', 'Ahmedabad')}
                      />
                    </div>
                    <div className="form-group">
                      <label>{t('checkout.state', 'State')}</label>
                      <input
                        type="text"
                        name="state"
                        value={address.state}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterState', 'Gujarat')}
                      />
                    </div>
                    <div className="form-group">
                      <label>{t('checkout.zip', 'Zip Code')}</label>
                      <input
                        type="text"
                        name="zip"
                        value={address.zip}
                        onChange={handleAddressChange}
                        placeholder={t('checkout.enterZip', '380001')}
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

                  <label className={`payment-option ${paymentMethod === 'upi' ? 'payment-option--selected' : ''}`}>
                    <input
                      type="radio"
                      name="payment"
                      value="upi"
                      checked={paymentMethod === 'upi'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span className="payment-icon">📱</span>
                    <span className="payment-label">{t('checkout.upi', 'UPI')}</span>
                  </label>

                  <label className={`payment-option ${paymentMethod === 'card' ? 'payment-option--selected' : ''}`}>
                    <input
                      type="radio"
                      name="payment"
                      value="card"
                      checked={paymentMethod === 'card'}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <span className="payment-icon">💳</span>
                    <span className="payment-label">{t('checkout.debitCard', 'Debit/Credit Card')}</span>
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
                <span style={{ color: '#3a8a3a' }}>{t('checkout.free', 'FREE')}</span>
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
