import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { userAPI } from "../../api";
import shopStorage from "../../services/shopStorage";
import { DEFAULT_PRODUCT_IMAGE, getPrimaryImage } from "../../utils/imageUtils";
import "../styles/Home.css";

const TRUST = [
  { icon: "🛡️", key: "handmade", desc: "100% Authentic Artisan Work" },
  { icon: "🚚", key: "shipping", desc: "Global Delivery from Kutch" },
  { icon: "🔒", key: "secure", desc: "Secure Local Payments" },
];

export default function Home() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const response = await userAPI.getProducts();
        setProducts((response.data?.data || []).filter((product) => product.approvalStatus === "approved" && product.isActive));
        setLoadError("");
      } catch (error) {
        setLoadError(error.response?.data?.message || "Unable to load featured products right now.");
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  const featuredProducts = useMemo(() => products.slice(0, 8), [products]);

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (email) {
      setIsSubscribed(true);
      setEmail("");
    }
  };

  const handleAddToCart = (product) => {
    shopStorage.addToCart(product, 1);
    alert(`Added ${product.title} to your cart.`);
  };

  return (
    <main className="homepage">
      {/* ── HERO SECTION ── */}
      <section className="hero-premium">
        <div className="container hero-flex">
          <div className="hero-text-content">
            <span className="hero-tag">VIBRANT GUJARAT</span>
            <h1 className="hero-display-title">Heritage Crafts <br/>Direct from the Artisans</h1>
            <p className="hero-description">From the arid deserts of Kutch to the shores of Saurashtra, explore 1000 years of handmade history.</p>
            <div className="hero-btn-group">
              <Link to="/products" className="btn-main">Shop All Crafts</Link>
              <Link to="/artist-login" className="btn-outline">Add as Artist</Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-img-frame">
              {/* Replace with your hero image */}
              <img src="/images/hero-bg.jpg" alt="Artisan at work" />
              <div className="hero-floating-card">
                <strong>Empowering Lives</strong>
                <span>Supporting 500+ Families</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST BAR ── */}
      <section className="trust-bar-v2">
        <div className="container trust-grid-v2">
          {TRUST.map((item) => (
            <div className="trust-card" key={item.key}>
              <span className="trust-icon-v2">{item.icon}</span>
              <div className="trust-text-v2">
                <h4>{item.key.toUpperCase()}</h4>
                <p>{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURED PRODUCTS ── */}
      <section className="section-padding bg-soft">
        <div className="container">
          <div className="section-header-between">
            <div>
              <span className="sub-title">NEW ARRIVALS</span>
              <h2>Curated Handmade Treasures</h2>
            </div>
            <Link to="/products" className="text-link">View Full Gallery →</Link>
          </div>
          
          <div className="products-layout">
            {loading ? (
              <div className="prod-list-state">Loading products...</div>
            ) : loadError ? (
              <div className="prod-list-state prod-list-state--error">{loadError}</div>
            ) : featuredProducts.length ? featuredProducts.map((p) => (
              <div className="premium-product-card" key={p._id}>
                <div className="image-container">
                  <img src={getPrimaryImage(p.images)} alt={p.title} onError={(e) => { e.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }} />
                  <span className="badge-category">{p.categoryId?.name || "Craft"}</span>
                </div>
                <div className="product-details">
                  <span className="artisan-name">By {p.createdBy?.name || p.artistId?.name || "Seller"}</span>
                  <h3>{p.title}</h3>
                  <div className="price-row">
                    <span className="price-tag">₹{Number(p.price).toLocaleString()}</span>
                    <span className="rating-tag">★ {Number(p.rating || 0).toFixed(1)}</span>
                  </div>
                  <button 
                    className="add-to-cart-minimal"
                    onClick={() => handleAddToCart(p)}
                  >
                    Collect this Piece
                  </button>
                </div>
              </div>
            )) : <div className="prod-list-state">No approved products found.</div>}
          </div>
        </div>
      </section>

      {/* ── NEWSLETTER ── */}
      <section className="newsletter-premium">
        <div className="container newsletter-box">
          {isSubscribed ? (
            <div className="success-message">
              <h2>Welcome to the Community! ✨</h2>
              <p>We'll notify you when new artisan batches arrive.</p>
            </div>
          ) : (
            <>
              <h2>Preserve the Craft</h2>
              <p>Sign up to receive stories about the artisans and exclusive early-bird discounts.</p>
              <form className="newsletter-form-v2" onSubmit={handleNewsletterSubmit}>
                <input 
                  type="email" 
                  placeholder="Your Email Address" 
                  required 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button type="submit">Join Now</button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}