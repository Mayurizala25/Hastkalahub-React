import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authAPI, clearAuthStorage, userAPI } from "../../api";
import shopStorage from "../../services/shopStorage";
import { DEFAULT_PRODUCT_IMAGE, getPrimaryImage } from "../../utils/imageUtils";
import "../styles/Account.css";

const STATUS_COLOR = {
  pending:   { bg: "#fff7e0", color: "#b87c00" },
  confirmed: { bg: "#e0f4e0", color: "#2a7a2a" },
  shipped:   { bg: "#e0eeff", color: "#1a5abf" },
  delivered: { bg: "#e8f8ee", color: "#1e7a3a" },
  cancelled: { bg: "#ffeaea", color: "#c0392b" },
  returned:  { bg: "#f5e8ff", color: "#7b2dba" },
};

export default function Account({ initialTab = "profile" }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [userData, setUserData] = useState(JSON.parse(localStorage.getItem("userData") || "{}"));
  const [tab, setTab] = useState(initialTab);
  const [form, setForm] = useState({
    fullName: userData.fullName || userData.name || "",
    email:    userData.email    || "",
    phone:    userData.phone    || "",
    city:     userData.city     || "",
    state:    userData.state    || "",
  });
  const [saved, setSaved] = useState(false);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(() => shopStorage.getWishlist());

  useEffect(() => {
    setTab(initialTab);

    const load = async () => {
      try {
        const [profileRes, ordersRes] = await Promise.all([
          authAPI.getProfile(),
          userAPI.getOrders(),
        ]);
        const profile = profileRes.data?.data || {};
        setUserData(profile);
        setForm({
          fullName: profile.fullName || profile.name || "",
          email: profile.email || "",
          phone: profile.phone || "",
          city: profile.city || "",
          state: profile.state || "",
        });
        setOrders(ordersRes.data?.data || []);

        const productsRes = await userAPI.getProducts();
        setProducts((productsRes.data?.data || []).filter(
          (product) => product.approvalStatus === 'approved' && product.isActive
        ));
      } catch {
        setOrders([]);
        setProducts([]);
      }
    };

    load();

    const syncWishlist = () => setWishlistIds(shopStorage.getWishlist());
    window.addEventListener('hkh-wishlist-updated', syncWishlist);
    return () => window.removeEventListener('hkh-wishlist-updated', syncWishlist);
  }, [initialTab]);

  const wishlistProducts = useMemo(
    () => products.filter((product) => wishlistIds.includes(product._id)),
    [products, wishlistIds]
  );

  useEffect(() => {
    if (!products.length || !wishlistIds.length) return;

    const productIds = new Set(products.map((product) => product._id));
    const validWishlistIds = wishlistIds.filter((id) => productIds.has(id));

    if (validWishlistIds.length !== wishlistIds.length) {
      shopStorage.setWishlist(validWishlistIds);
      setWishlistIds(validWishlistIds);
    }
  }, [products, wishlistIds]);

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    setSaved(false);
  }

  function saveProfile(e) {
    e.preventDefault();
    authAPI.updateProfile({
      name: form.fullName,
      phone: form.phone,
      address: userData.address || "",
      city: form.city,
      state: form.state,
      zip: userData.zip || "",
    })
      .then((response) => {
        const updated = response.data?.data || response.data?.user || userData;
        setUserData(updated);
        localStorage.setItem("userData", JSON.stringify(updated));
        localStorage.setItem("user", JSON.stringify(updated));
        setSaved(true);
      })
      .catch(() => {
        setSaved(false);
      });
  }

  function logout() {
    clearAuthStorage();
    window.dispatchEvent(new Event("storage"));
    navigate("/login", { replace: true });
  }

  const TABS = [
    { id: "profile",   icon: "👤", label: t("account.profile")   },
    { id: "orders",    icon: "📦", label: t("account.orders")    },
    { id: "wishlist",  icon: "❤️",  label: t("account.wishlist")  },
    { id: "addresses", icon: "📍", label: t("account.addresses") },
    { id: "settings",  icon: "⚙️",  label: t("account.settings")  },
  ];

  return (
    <div className="account-page">
      <div className="container account-layout">

        {/* Sidebar */}
        <aside className="account-sidebar">
          <div className="account-avatar">
            <div className="avatar-circle">
              {(form.fullName || t("account.user"))[0].toUpperCase()}
            </div>
            <div>
              <strong>{form.fullName || t("account.user")}</strong>
              <span>{form.email || userData.email || "member@hastkalahub.com"}</span>
            </div>
          </div>

          <nav className="account-nav">
            {TABS.map(tab_ => (
              <button key={tab_.id}
                className={`account-nav-btn ${tab === tab_.id ? "account-nav-btn--active" : ""}`}
                onClick={() => setTab(tab_.id)}>
                <span>{tab_.icon}</span> {tab_.label}
              </button>
            ))}
            <button className="account-nav-btn account-nav-btn--logout" onClick={logout}>
              <span>🚪</span> {t("account.logout")}
            </button>
          </nav>
        </aside>

        {/* Content */}
        <main className="account-content">

          {/* Profile */}
          {tab === "profile" && (
            <div className="account-card">
              <h2>{t("account.profile")}</h2>
              {saved && <div className="account-success">{t("account.profileSaved")}</div>}
              <form className="co-form" onSubmit={saveProfile}>
                <div className="form-row">
                  <div className="form-group">
                    <label>{t("account.formLabels.fullName")}</label>
                    <input name="fullName" value={form.fullName} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label>{t("account.formLabels.email")}</label>
                    <input name="email" type="email" value={form.email} onChange={handleChange} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>{t("account.formLabels.phone")}</label>
                    <input name="phone" value={form.phone} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label>{t("account.formLabels.city")}</label>
                    <input name="city" value={form.city} onChange={handleChange} />
                  </div>
                </div>
                <button type="submit" className="co-btn co-btn--primary co-submit">
                  {t("account.saveChanges")}
                </button>
              </form>
            </div>
          )}

          {/* Orders */}
          {tab === "orders" && (
            <div className="account-card">
              <h2>{t("account.orders")}</h2>
              {orders.length === 0 ? (
                <div className="account-empty">
                  <span>📦</span><p>{t("account.noOrders")}</p>
                </div>
              ) : (
                <div className="orders-list">
                  {orders.map(order => {
                    const sc = STATUS_COLOR[order.status] || STATUS_COLOR.pending;
                    const createdAt = order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-IN") : "Recent";
                    const itemCount = order.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0) || 0;
                    return (
                      <div className="order-card" key={order._id}>
                        <div className="order-meta">
                          <div>
                            <strong className="order-id">#{String(order._id).slice(-6).toUpperCase()}</strong>
                            <span className="order-date">{createdAt} · {itemCount} {itemCount > 1 ? t("account.items") : t("account.item")}</span>
                          </div>
                          <span className="order-status"
                            style={{ background: sc.bg, color: sc.color }}>
                            {t(`account.status.${order.status}`)}
                          </span>
                        </div>
                        <div className="order-footer">
                          <strong className="order-total">₹{Number(order.totalAmount || 0).toLocaleString()}</strong>
                          <button className="order-view-btn">{t("account.viewOrder")}</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Wishlist */}
          {tab === "wishlist" && (
            <div className="account-card">
              <h2>{t("account.wishlist")}</h2>
              {wishlistProducts.length === 0 ? (
                <div className="account-empty">
                  <span>❤️</span><p>{t("account.noWishlist", "Your wishlist is empty. Start adding products you love!")}</p>
                </div>
              ) : (
                <div className="orders-list">
                  {wishlistProducts.map((product) => (
                    <div className="order-card" key={product._id}>
                      <div className="order-meta">
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                          <img
                            src={getPrimaryImage(product.images)}
                            alt={product.title}
                            onError={(e) => { e.currentTarget.src = DEFAULT_PRODUCT_IMAGE; }}
                            style={{ width: 52, height: 52, borderRadius: 12, objectFit: 'cover', border: '1px solid #eadfce' }}
                          />
                          <div>
                            <strong className="order-id">{product.title}</strong>
                            <span className="order-date">₹{Number(product.price || 0).toLocaleString()}</span>
                          </div>
                        </div>
                        <span className="order-status" style={{ background: '#fdf2e3', color: '#9a5a19' }}>
                          ❤️ Saved
                        </span>
                      </div>
                      <div className="order-footer">
                        <strong className="order-total">Stock: {Number(product.stock || 0)}</strong>
                        <button className="order-view-btn" onClick={() => navigate(`/product/${product._id}`)}>
                          {t("account.viewItem", "View")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Addresses */}
          {tab === "addresses" && (
            <div className="account-card">
              <h2>{t("account.addresses")}</h2>
              <div className="address-card">
                <div className="address-badge">Default</div>
                <p><strong>{form.fullName}</strong></p>
                <p>{form.city}, {form.state}</p>
                <p>📞 {form.phone}</p>
              </div>
            </div>
          )}

          {/* Settings */}
          {tab === "settings" && (
            <div className="account-card">
              <h2>{t("account.settings")}</h2>
              <div className="settings-item settings-item--danger">
                <div>
                  <strong>Delete Account</strong>
                  <span>This action cannot be undone</span>
                </div>
                <button className="co-btn co-btn--danger">Delete</button>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}