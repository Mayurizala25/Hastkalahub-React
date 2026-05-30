# Full Language Switching - Implementation Examples

Complete working examples for implementing English ↔ Gujarati language switching across your project.

---

## 📌 Example 1: Simple Component (Static Text Only)

**File**: `src/userside/pages/About.jsx`

```jsx
import { useTranslation } from "react-i18next";

export default function About() {
  const { t } = useTranslation();

  return (
    <section className="about-page">
      <h1>{t("about.title")}</h1>

      <div className="about-section">
        <h2>{t("about.mission")}</h2>
        <p>{t("about.missionText")}</p>
      </div>

      <div className="about-section">
        <h2>{t("about.vision")}</h2>
        <p>{t("about.visionText")}</p>
      </div>

      <button onClick={() => navigate("/artist-signup")}>
        {t("about.joinUs")}
      </button>
    </section>
  );
}
```

**Translation Keys** (both `en.json` and `gu.json`):

```json
{
  "about": {
    "title": "About HastKalaHub",
    "mission": "Our Mission",
    "missionText": "To empower local Gujarati artisans...",
    "vision": "Our Vision",
    "visionText": "A world where traditional arts thrive...",
    "joinUs": "Join Us as an Artisan"
  }
}
```

---

## 📌 Example 2: Form Component (Labels, Placeholders, Errors)

**File**: `src/userside/pages/Contact.jsx`

```jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function Contact() {
  const { t } = useTranslation();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validation
    const newErrors = {};
    if (!form.name) newErrors.name = t("common.required");
    if (!form.email) newErrors.email = t("common.required");
    if (!form.email.includes("@")) newErrors.email = t("common.invalidEmail");

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Submit form...
    console.log("Form submitted:", form);
  };

  return (
    <form onSubmit={handleSubmit} className="contact-form">
      <h1>{t("contact.title")}</h1>
      <p>{t("contact.subtitle")}</p>

      <div className="form-group">
        <label htmlFor="name">{t("contact.name")}</label>
        <input
          id="name"
          name="name"
          type="text"
          value={form.name}
          onChange={handleChange}
          className={errors.name ? "input--error" : ""}
        />
        {errors.name && <span className="error">{errors.name}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="email">{t("contact.email")}</label>
        <input
          id="email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          className={errors.email ? "input--error" : ""}
        />
        {errors.email && <span className="error">{errors.email}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="message">{t("contact.message")}</label>
        <textarea
          id="message"
          name="message"
          value={form.message}
          onChange={handleChange}
          rows="5"
        />
      </div>

      <button type="submit" className="btn-primary">
        {t("contact.send")}
      </button>
    </form>
  );
}
```

**Translation Keys**:

```json
{
  "contact": {
    "title": "Contact Us",
    "subtitle": "We'd love to hear from you",
    "name": "Your Name",
    "email": "Your Email",
    "message": "Message",
    "send": "Send Message"
  },
  "common": {
    "required": "This field is required.",
    "invalidEmail": "Please enter a valid email."
  }
}
```

---

## 📌 Example 3: Product Card Component (Conditional Text, Status)

**File**: `src/userside/components/ProductCard.jsx`

```jsx
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export default function ProductCard({ product }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isWishlisted, setIsWishlisted] = useState(false);

  const isInStock = product.stock > 0;
  const pricePercentage = product.discount || 0;

  return (
    <div className="product-card">
      <div className="product-image">
        <img src={product.images[0]} alt={product.title} />
        {!isInStock && (
          <div className="badge-out-of-stock">{t("products.outOfStock")}</div>
        )}
        {pricePercentage > 0 && (
          <div className="badge-discount">-{pricePercentage}%</div>
        )}
      </div>

      <div className="product-info">
        <h3>{product.title}</h3>
        <p className="category">{product.category?.name}</p>

        <div className="price-section">
          <span className="price">
            {t("common.rupee")}
            {product.price.toLocaleString()}
          </span>
          {product.originalPrice && (
            <span className="original-price">
              {t("common.rupee")}
              {product.originalPrice.toLocaleString()}
            </span>
          )}
        </div>

        <div className="rating">
          ⭐ {product.rating} ({product.reviewCount}{" "}
          {t("productDetail.reviewCount")})
        </div>
      </div>

      <div className="product-actions">
        <button
          className="btn-wishlist"
          onClick={() => setIsWishlisted(!isWishlisted)}
          title={t("products.wishlist")}
        >
          {isWishlisted ? "❤️" : "🤍"}
        </button>

        <button
          className="btn-primary"
          disabled={!isInStock}
          onClick={() => addToCart(product)}
        >
          {isInStock ? t("products.addToCart") : t("products.outOfStock")}
        </button>

        <button
          className="btn-secondary"
          onClick={() => navigate(`/product/${product._id}`)}
        >
          {t("products.viewDetails")}
        </button>
      </div>
    </div>
  );
}
```

**Translation Keys**:

```json
{
  "products": {
    "addToCart": "Add to Cart",
    "viewDetails": "View Details",
    "outOfStock": "Out of Stock",
    "wishlist": "Save to Wishlist"
  },
  "productDetail": {
    "reviewCount": "reviews"
  },
  "common": {
    "rupee": "₹"
  }
}
```

---

## 📌 Example 4: Data List Component (Dynamic Data + Status)

**File**: `src/userside/pages/Orders.jsx`

```jsx
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { userAPI } from "../../api";

export default function Orders() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const response = await userAPI.getOrders();
      setOrders(response.data?.data || []);
    } catch (error) {
      console.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">{t("common.loading")}</div>;
  }

  if (orders.length === 0) {
    return (
      <div className="empty-state">
        <p>{t("account.noOrders")}</p>
        <button onClick={() => navigate("/marketplace")}>
          {t("cart.continueShopping")}
        </button>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <h1>{t("account.orders")}</h1>

      <div className="orders-list">
        {orders.map((order) => (
          <div key={order._id} className="order-card">
            <div className="order-header">
              <div>
                <h3>
                  {t("account.orderDate")}: {formatDate(order.createdAt)}
                </h3>
                <p className="order-id">#{order._id.slice(-6).toUpperCase()}</p>
              </div>
              <span className={`order-status status-${order.status}`}>
                {t(`account.status.${order.status}`)}
              </span>
            </div>

            <div className="order-items">
              <h4>{t("checkout.orderSummary")}</h4>
              {order.items.map((item) => (
                <div key={item._id} className="order-item">
                  <img src={item.image} alt={item.title} />
                  <div>
                    <p>{item.title}</p>
                    <p className="quantity">
                      {t("checkout.quantity")}: {item.quantity}
                    </p>
                  </div>
                  <p className="price">
                    {t("common.rupee")}
                    {(item.price * item.quantity).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            <div className="order-summary">
              <div className="summary-row">
                <span>{t("checkout.subtotal")}</span>
                <span>
                  {t("common.rupee")}
                  {order.subtotal.toLocaleString()}
                </span>
              </div>
              <div className="summary-row">
                <span>{t("checkout.shipping")}</span>
                <span>{t("checkout.free")}</span>
              </div>
              <div className="summary-row total">
                <span>{t("account.orderTotal")}</span>
                <span>
                  {t("common.rupee")}
                  {order.totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            <button className="btn-primary">{t("account.viewOrder")}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString("en-IN");
}
```

---

## 📌 Example 5: Dashboard with Tabs & Dropdowns

**File**: `src/ARTIST/pages/ArtistDashboard.jsx`

```jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function ArtistDashboard() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("overview");
  const [filterPeriod, setFilterPeriod] = useState("month");

  const TABS = [
    { id: "overview", label: t("artist.dashboard"), icon: "📊" },
    { id: "products", label: t("artist.myProducts"), icon: "📦" },
    { id: "orders", label: "Orders", icon: "🛒" },
    { id: "earnings", label: t("artist.earnings"), icon: "💰" },
  ];

  const PERIODS = [
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "quarter", label: "This Quarter" },
    { value: "year", label: "This Year" },
  ];

  return (
    <div className="dashboard">
      <h1>{t("artist.welcome")} Artist Name</h1>

      {/* Tab Navigation */}
      <div className="tab-navigation">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      {/* Period Filter */}
      <div className="period-selector">
        <label>{t("checkout.done")}:</label>
        <select
          value={filterPeriod}
          onChange={(e) => setFilterPeriod(e.target.value)}
        >
          {PERIODS.map((period) => (
            <option key={period.value} value={period.value}>
              {period.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="dashboard-section">
          <h2>{t("artist.earnings_chart")}</h2>
          {/* Chart component here */}
        </div>
      )}

      {activeTab === "products" && (
        <div className="dashboard-section">
          <div className="section-header">
            <h2>{t("artist.myProducts")}</h2>
            <button className="btn-primary">➕ {t("artist.addProduct")}</button>
          </div>
          {/* Products list here */}
        </div>
      )}

      {activeTab === "earnings" && (
        <div className="dashboard-section">
          <h2>{t("artist.totalSales")}</h2>
          {/* Earnings stats here */}
        </div>
      )}
    </div>
  );
}
```

---

## 📌 Example 6: Modal/Dialog with Confirmation

**File**: `src/components/DeleteConfirmDialog.jsx`

```jsx
import { useTranslation } from "react-i18next";

export default function DeleteConfirmDialog({ item, onConfirm, onCancel }) {
  const { t } = useTranslation();

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>⚠️ {t("common.confirm")}</h2>
        <p>
          {t("artist.deleteConfirm")}
          <br />
          <strong>{item.name}</strong>
        </p>

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onCancel}>
            {t("common.cancel")}
          </button>
          <button className="btn-danger" onClick={onConfirm}>
            {t("common.delete")}
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

## ✅ Translation Keys Checklist

### ✨ Already Translated Keys in `en.json` & `gu.json`:

- ✅ All navigation items (`nav.*`)
- ✅ Authentication pages (`auth.*`)
- ✅ Homepage sections (`home.*`)
- ✅ Product listings (`products.*`)
- ✅ Product details (`productDetail.*`)
- ✅ Shopping cart (`cart.*`)
- ✅ Checkout process (`checkout.*`)
- ✅ User account (`account.*`)
- ✅ Artist dashboard (`artist.*`)
- ✅ Common buttons (`common.*`)
- ✅ Footer content (`footer.*`)
- ✅ Error pages (`errors.*`)

### 📝 Keys to Add as You Build Components:

1. **Marketplace/Browse Page**
   - Filter labels
   - Sort options
   - "No results" messages
   - Pagination text

2. **Wishlist Page**
   - Empty state message
   - Remove from wishlist text
   - "Move to cart" action

3. **Search Results Page**
   - "Search results for..." text
   - Number of results
   - Sort and filter options

4. **Admin Dashboard**
   - User management labels
   - Product approval texts
   - Analytics labels
   - Report generation options

5. **Settings Pages**
   - Preference options
   - Save/Update buttons
   - Success/error messages

---

## 🎨 Language Toggle Button (Already Implemented)

**Location**: `src/userside/components/Header.jsx`

The button is already in the header showing:

- English: "ગુજરાતી" (shows Gujarati text to switch to Gujarati)
- Gujarati: "English" (shows English text to switch to English)

Uses `toggleLanguage()` from `useLanguage()` hook which:

1. Switches language instantly
2. Saves preference to localStorage
3. All components re-render automatically

---

## 🧪 Quick Testing Guide

1. **Open DevTools** → Application → LocalStorage
2. Look for keys: `lang` or `hk-lang`
3. Value should be `"en"` or `"gu"`
4. Click language button → Value should change
5. Refresh page → Language should persist

---

## 🚀 Implementation Priority

1. **Phase 1** (Done ✅)
   - i18n setup
   - Translation files
   - Navigation & Header
   - Checkout page
   - Account page

2. **Phase 2** (To Do)
   - Product pages
   - Category pages
   - Marketplace/Browse

3. **Phase 3** (To Do)
   - Artist Dashboard
   - Admin Panel
   - All admin components

4. **Phase 4** (To Do)
   - Home page sections
   - Static pages (About, Contact)
   - Error pages

---

## 💡 Pro Tips

1. **Always add translations to BOTH en.json AND gu.json**
   - Missing keys will show warnings in console
   - User will see missing key string (e.g., "checkout.myKey")

2. **Use consistent key naming**
   - `nav.home` not `navbar.homeLink` or `navigation.home`
   - Keep it hierarchical and predictable

3. **Test with real language switching**
   - Don't just check if text appears
   - Click language button multiple times
   - Verify it switches instantly
   - Check localStorage persistence

4. **Use i18n browser extension**
   - Chrome: "i18n Inspector"
   - Helps debug translation issues
   - Shows all available keys

5. **Create a translation checklist**
   - Print out component list
   - Check off as you add translations
   - Prevents missed components

---

**Ready to add translations to your components? Pick an example above that matches your component type and follow the pattern!** ✨
