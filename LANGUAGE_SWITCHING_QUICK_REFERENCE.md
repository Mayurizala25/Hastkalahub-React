# Language Switching - Quick Reference Card

**Quick lookup guide for implementing English ↔ Gujarati switching in your components.**

---

## 🚀 3-Step Setup (Already Done ✅)

```jsx
// 1. Import translation hook
import { useTranslation } from "react-i18next";

// 2. Use in your component
export default function MyComponent() {
  const { t } = useTranslation();

  // 3. Replace hardcoded text
  return <button>{t("products.addToCart")}</button>;
}
```

---

## 📝 Quick Reference: Common Translation Keys

| Component | English Key                   | English Text            | Gujarati Text      |
| --------- | ----------------------------- | ----------------------- | ------------------ |
| Button    | `common.save`                 | Save                    | સેવ                |
| Button    | `common.cancel`               | Cancel                  | રદ કરો             |
| Button    | `common.delete`               | Delete                  | કાઢી નાખો          |
| Button    | `common.edit`                 | Edit                    | સંપાદિત            |
| Button    | `products.addToCart`          | Add to Cart             | કાર્ટમાં ઉમેરો     |
| Button    | `products.viewDetails`        | View Details            | વિવરણ જુઓ          |
| Label     | `account.formLabels.fullName` | Full Name               | પૂર્ણ નામ          |
| Label     | `account.formLabels.email`    | Email                   | ઈમેલ               |
| Label     | `account.formLabels.phone`    | Phone                   | ફોન                |
| Status    | `account.status.pending`      | Pending                 | બાકી               |
| Status    | `account.status.shipped`      | Shipped                 | રવાના              |
| Status    | `account.status.delivered`    | Delivered               | ડિલિવર             |
| Message   | `account.noOrders`            | You have no orders yet. | હજુ કોઈ ઑર્ડર નથી. |
| Currency  | `common.rupee`                | ₹                       | ₹                  |
| Loading   | `common.loading`              | Loading…                | લોડ થઈ રહ્યું…     |

---

## ⚡ Quick Implementation Examples

### Example 1: Simple Text

```jsx
// Before
<h1>My Profile</h1>

// After
<h1>{t("account.profile")}</h1>
```

### Example 2: Form Labels

```jsx
// Before
<label>Email Address</label>

// After
<label>{t("account.formLabels.email")}</label>
```

### Example 3: Button with Icon

```jsx
// Before
<button>Delete Product</button>

// After
<button>🗑️ {t("common.delete")}</button>
```

### Example 4: Conditional Text

```jsx
// Before
{
  status === "pending" ? "Pending" : "Confirmed";
}

// After
{
  t(`account.status.${status}`);
}
```

### Example 5: List Item Count

```jsx
// Before
<span>{count} items</span>

// After
<span>
  {count} {count > 1 ? t("account.items") : t("account.item")}
</span>
```

### Example 6: Dynamic Data with Translation

```jsx
// Before
<h3>{product.title} - ₹{price}</h3>

// After
<h3>{product.title} - {t("common.rupee")}{price.toLocaleString()}</h3>
```

---

## 🎯 File Locations

```
PROJECT ROOT
├── src/
│   ├── i18n.js                    ← Main i18n config
│   ├── context/
│   │   └── LanguageContext.js      ← Language toggle logic
│   ├── locales/
│   │   ├── en.json                ← English translations
│   │   └── gu.json                ← Gujarati translations
│   ├── userside/
│   │   ├── components/
│   │   │   └── Header.jsx          ← Language toggle button here
│   │   └── pages/
│   │       ├── Checkout.jsx        ✅ Done
│   │       ├── Account.jsx         ✅ Done
│   │       └── ...
│   ├── ARTIST/
│   │   └── pages/                  ← To update
│   └── admin/
│       └── pages/                  ← To update
└── LANGUAGE_SWITCHING_*.md         ← This guide & examples
```

---

## ✅ Verification Checklist

- [ ] All hardcoded English text replaced with `t()` calls
- [ ] All keys exist in BOTH `en.json` AND `gu.json`
- [ ] Language toggle button works (Header.jsx)
- [ ] Language persists after page refresh
- [ ] No console errors about missing keys
- [ ] All dynamic data from API shown as-is (not translated)
- [ ] UI labels translated, but category/product names from API not translated
- [ ] Numbers use `toLocaleString()`
- [ ] Dates use proper locale formatting

---

## 🔧 Common Mistakes & Fixes

### ❌ Mistake 1: Only translating one language

```jsx
// WRONG - Missing Gujarati
// en.json
{ "products": { "newKey": "New Product" } }
// gu.json - NO "newKey" entry

// RIGHT - Both files have the key
// en.json & gu.json both have "newKey"
```

### ❌ Mistake 2: Using fallback instead of translation

```jsx
// WRONG - Uses fallback instead of translation
{
  t("missing.key", "Default Text");
}

// RIGHT - Key should exist in translation files
{
  t("products.title");
} // Key exists in both en.json & gu.json
```

### ❌ Mistake 3: Translating API data

```jsx
// WRONG - Translates product name from API
{
  t("products.title");
} // NO! This is user input from API

// RIGHT - Show API data as-is
{
  product.title;
} // This is from database, not UI text
```

### ❌ Mistake 4: Not importing hook

```jsx
// WRONG - No useTranslation import
export default function MyComp() {
  return <button>{t("common.save")}</button> // ERROR!
}

// RIGHT - Import first
import { useTranslation } from "react-i18next";
export default function MyComp() {
  const { t } = useTranslation();
  return <button>{t("common.save")}</button> // OK!
}
```

### ❌ Mistake 5: Inconsistent key naming

```jsx
// WRONG - Inconsistent naming
{
  t("button.addToCart");
} // Should be "products.addToCart"
{
  t("checkout.addCart");
} // Wrong section
{
  t("common.add_to_cart");
} // Wrong format

// RIGHT - Consistent naming
{
  t("products.addToCart");
} // Correct
```

---

## 📊 Translation Keys by Category

### Navigation

```json
"nav": {
  "home": "Home",
  "shop": "Shop",
  "artists": "Artists",
  "categories": "Categories",
  "login": "Login",
  "logout": "Logout",
  "myProfile": "My Profile",
  "myOrders": "My Orders",
  "settings": "Settings"
}
```

### Checkout

```json
"checkout": {
  "title": "Checkout",
  "shippingAddress": "Shipping Address",
  "paymentMethod": "Payment Method",
  "placeOrder": "Place Order",
  "subtotal": "Subtotal",
  "shipping": "Shipping",
  "total": "Total"
}
```

### Common Actions

```json
"common": {
  "save": "Save",
  "cancel": "Cancel",
  "delete": "Delete",
  "edit": "Edit",
  "loading": "Loading…",
  "rupee": "₹"
}
```

---

## 🎨 Language Toggle Implementation

**Already in Header.jsx:**

```jsx
// Import language context
import { useLanguage } from "../../context/LanguageContext";

// Use in component
const { language, toggleLanguage } = useLanguage();

// Add button
<button onClick={toggleLanguage}>
  {language === "en" ? "ગુજરાતી" : "English"}
</button>;

// That's it! It:
// ✅ Changes language instantly
// ✅ Saves to localStorage
// ✅ Triggers re-render of all components using t()
```

---

## 🧪 Testing Language Switch

1. **In Browser:**
   - Click language toggle button → Should change instantly
   - Refresh page → Language should persist
   - Open DevTools → Application → LocalStorage → Check "lang" key

2. **In Console:**

   ```javascript
   // Check current language
   i18next.language; // Should be "en" or "gu"

   // Check translation
   i18next.t("products.addToCart");

   // Change language programmatically
   i18next.changeLanguage("gu");
   ```

3. **Check for Errors:**
   - Open DevTools Console
   - Look for "i18next::translator: key missing" warnings
   - If you see any, add that key to both en.json and gu.json

---

## 📚 Documentation Files in Project

1. **LANGUAGE_SWITCHING_GUIDE.md**
   - Comprehensive guide with setup, best practices, troubleshooting

2. **LANGUAGE_SWITCHING_EXAMPLES.md**
   - 6 complete working examples for different component types
   - Copy-paste ready code

3. **LANGUAGE_SWITCHING_QUICK_REFERENCE.md** (This file)
   - Quick lookup table and common mistakes
   - For fast reference while coding

---

## 🚦 Implementation Workflow

1. **Find hardcoded English text** in component
2. **Create translation key** (e.g., "products.addToCart")
3. **Add to BOTH files:**
   - `src/locales/en.json` → English text
   - `src/locales/gu.json` → Gujarati text
4. **Import and use in component:**
   ```jsx
   import { useTranslation } from "react-i18next";
   const { t } = useTranslation();
   ```
5. **Replace text with t() call:**
   ```jsx
   {
     t("products.addToCart");
   }
   ```
6. **Test:**
   - Toggle language
   - Verify text changes
   - Check console for errors

---

## ⏱️ Estimated Time per Component

- Simple component (only text): **2-5 minutes**
- Form component (labels + validation): **5-10 minutes**
- Dashboard component (tabs, filters): **10-15 minutes**
- Complex component (dynamic data, conditions): **15-20 minutes**

---

## 🎯 Translation Coverage

| Category         | Files                           | Status     |
| ---------------- | ------------------------------- | ---------- |
| Navigation       | Header.jsx                      | ✅ 100%    |
| Authentication   | Login, Register, ForgotPassword | ✅ 100%    |
| Checkout         | Checkout.jsx                    | ✅ 100%    |
| Account          | Account.jsx                     | ✅ 100%    |
| Products         | ProductCard, ProductDetail      | ⚠️ Partial |
| Cart             | Cart.jsx                        | ✅ 95%     |
| Marketplace      | Browse, Filter, Search          | ⚠️ 20%     |
| Artist Dashboard | ArtistDashboard, AddProduct     | ⚠️ 50%     |
| Admin Panel      | ManageProducts, ManageUsers     | ⚠️ 30%     |
| Home Page        | HomePage sections               | ⚠️ 40%     |
| Static Pages     | About, Contact, Privacy         | ✅ 80%     |

---

## 💬 Need Help?

- Check **LANGUAGE_SWITCHING_GUIDE.md** for detailed setup
- Look at **LANGUAGE_SWITCHING_EXAMPLES.md** for your component type
- Review header component at **src/userside/components/Header.jsx** as working example
- Search this quick reference for similar pattern

---

**Remember: ALWAYS add keys to BOTH en.json AND gu.json! 🔑**

Last Updated: May 5, 2026
