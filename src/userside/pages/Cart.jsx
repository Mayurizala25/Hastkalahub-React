import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import shopStorage from "../../services/shopStorage";
import { DEFAULT_PRODUCT_IMAGE, getPrimaryImage } from "../../utils/imageUtils";
import "../styles/Cart.css";

export default function Cart() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const sync = () => setCart(shopStorage.getCart());
    sync();
    window.addEventListener("hkh-cart-updated", sync);
    return () => window.removeEventListener("hkh-cart-updated", sync);
  }, []);

  const updateQty = (productId, quantity) => {
    setLoading(true);
    try {
      if (quantity <= 0) {
        shopStorage.removeFromCart(productId);
        toast.success(t("cart.itemRemoved", "Item removed from cart"));
      } else {
        shopStorage.updateCartQuantity(productId, quantity);
        toast.success(t("cart.quantityUpdated", "Quantity updated"));
      }
      setCart(shopStorage.getCart());
    } finally {
      setLoading(false);
    }
  };

  const removeItem = (productId, title) => {
    shopStorage.removeFromCart(productId);
    setCart(shopStorage.getCart());
    toast.success(t("cart.removed", `${title} removed from cart`));
  };

  const subtotal = cart.reduce(
    (acc, item) => acc + Number(item.product?.price || 0) * Number(item.quantity || 0),
    0
  );

  const shipping = subtotal >= 2000 ? 0 : 99;
  const total = subtotal + shipping;

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast.error(t("cart.emptyCheckout", "Add items to proceed"));
      return;
    }
    navigate("/checkout", { state: { items: cart } });
  };

  if (!cart.length) {
    return (
      <div className="cart-page">
        <div className="container cart-empty">
          <div className="empty-visual">🛒</div>
          <h2>{t("cart.empty", "Your cart is lonely")}</h2>
          <p>{t("cart.emptyHint", "Add some handcrafted magic to it!")}</p>
          <Link to="/products" className="btn-primary" style={{ maxWidth: "250px", margin: "20px auto" }}>
            {t("cart.continueShopping", "Shop Collection")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        <h1 className="cart-title">{t("cart.title", "Shopping Bag")}</h1>

        <div className="cart-layout">
          <div className="cart-items">
            {cart.map((item) => (
              <div className="cart-item" key={item.productId}>
                <div className="cart-item-img-box">
                  {item.product?.images?.[0] ? (
                    <img 
                      src={getPrimaryImage(item.product.images)} 
                      alt={item.product.title} 
                      onError={(e) => { e.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }} 
                    />
                  ) : (
                    <span className="emoji-fallback">📦</span>
                  )}
                </div>

                <div className="cart-item-info">
                  <h3>{item.product?.title}</h3>
                  <p className="cart-item-category">{item.product?.categoryId?.name || "Craft"}</p>
                  <span className="cart-item-price">₹{Number(item.product?.price || 0)}</span>
                </div>

                <div className="cart-qty-controls">
                  <button 
                    onClick={() => updateQty(item.productId, Number(item.quantity) - 1)}
                    disabled={loading}
                  >
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button 
                    onClick={() => updateQty(item.productId, Number(item.quantity) + 1)}
                    disabled={loading}
                  >
                    +
                  </button>
                </div>

                <div className="cart-item-subtotal">
                  ₹{(Number(item.product?.price || 0) * Number(item.quantity || 0)).toLocaleString()}
                </div>

                <button 
                  className="cart-remove" 
                  onClick={() => removeItem(item.productId, item.product?.title || "Product")}
                  title="Remove"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <aside className="cart-summary">
            <h3>{t("cart.summaryTitle", "Order Summary")}</h3>

            <div className="summary-details">
              <div className="summary-row">
                <span>{t("cart.subtotal", "Subtotal")}</span>
                <span>₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="summary-row">
                <span>{t("cart.shipping", "Shipping")}</span>
                <span className="free-text">{shipping === 0 ? t("cart.free", "FREE") : `₹${shipping}`}</span>
              </div>
              <div className="summary-row summary-divider"></div>
              <div className="summary-row total">
                <span>{t("cart.total", "Total")}</span>
                <span>₹{total.toLocaleString()}</span>
              </div>

              <button 
                className="btn-checkout"
                onClick={handleCheckout}
                disabled={cart.length === 0 || loading}
              >
                {loading ? t("cart.updating", "Updating...") : t("cart.proceedCheckout", "Proceed to Checkout")}
              </button>

              <Link to="/products" className="btn-continue-shopping">
                {t("cart.continueShopping", "Continue Shopping")}
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
