# Full Language Switching Implementation Guide

This guide explains how to ensure 100% language switching (English ↔ Gujarati) across your HastKalaHub project.

---

## ✅ Current Setup (Already Configured)

### 1. **i18n Configuration**

- **File**: `src/i18n.js`
- **Status**: ✅ Already set up with English & Gujarati resources
- **Features**:
  - Loads translations from `src/locales/en.json` and `src/locales/gu.json`
  - Saves language preference to localStorage (`lang` & `hk-lang`)
  - Auto-loads saved language on app start
  - Fallback to English if language not found

### 2. **Language Context**

- **File**: `src/context/LanguageContext.js`
- **Status**: ✅ Provides `useLanguage()` hook with `toggleLanguage()` function
- **Usage**:
  ```jsx
  const { language, toggleLanguage, t } = useLanguage();
  ```

### 3. **Language Toggle Button**

- **Location**: Header component (`src/userside/components/Header.jsx`)
- **Status**: ✅ Implemented with button showing "ગુજરાતી" or "English"
- **Behavior**: Clicks toggle language instantly

---

## 🔧 How to Add Translations to Components

### Step 1: Import Translation Hook

```jsx
import { useTranslation } from "react-i18next";

function MyComponent() {
  const { t } = useTranslation();
  // ... rest of component
}
```

### Step 2: Replace Hardcoded Strings

**Before:**

```jsx
<button>Add to Cart</button>
<label>Full Name</label>
<span>No orders found</span>
```

**After:**

```jsx
<button>{t("products.addToCart")}</button>
<label>{t("account.formLabels.fullName")}</label>
<span>{t("account.noOrders")}</span>
```

### Step 3: Add Keys to Translation JSONs

**File**: `src/locales/en.json`

```json
{
  "products": {
    "addToCart": "Add to Cart"
  },
  "account": {
    "formLabels": {
      "fullName": "Full Name"
    },
    "noOrders": "You have no orders yet."
  }
}
```

**File**: `src/locales/gu.json`

```json
{
  "products": {
    "addToCart": "કાર્ટમાં ઉમેરો"
  },
  "account": {
    "formLabels": {
      "fullName": "પૂર્ણ નામ"
    },
    "noOrders": "હજુ કોઈ ઑર્ડર નથી."
  }
}
```

---

## 📋 Checklist: Components That Need Translation

### ✅ Completed

- [x] Header/Navbar
- [x] Checkout page
- [x] Account page
- [x] Translation files (en.json, gu.json)

### ⚠️ To Review & Update

**Userside Components:**

- [ ] `src/userside/pages/Marketplace.jsx` - Filter labels, sort options
- [ ] `src/userside/pages/ProductDetail.jsx` - Product info labels
- [ ] `src/userside/pages/Cart.jsx` - Cart item labels, totals
- [ ] `src/userside/pages/Wishlist.jsx` - Wishlist messages
- [ ] `src/userside/components/ProductCard.jsx` - Card labels
- [ ] `src/userside/components/CategoryCard.jsx` - Category info
- [ ] Search results page - Result messages

**Artist Dashboard:**

- [ ] `src/ARTIST/pages/ArtistDashboard.jsx`
- [ ] `src/ARTIST/pages/AddProduct.jsx`
- [ ] `src/ARTIST/pages/ManageProducts.jsx`
- [ ] `src/ARTIST/pages/Orders.jsx`

**Admin Dashboard:**

- [ ] `src/admin/pages/AdminDashboard.jsx`
- [ ] `src/admin/pages/ManageProducts.jsx`
- [ ] `src/admin/pages/ManageUsers.jsx`
- [ ] `src/admin/pages/ManageArtists.jsx`
- [ ] `src/admin/pages/ManageOrders.jsx`

**Common Pages:**

- [ ] `src/userside/pages/Home.jsx` - Hero, sections
- [ ] `src/userside/pages/About.jsx`
- [ ] `src/userside/pages/Contact.jsx`
- [ ] Error pages (404, 500, etc.)

---

## 🎯 Best Practices

### 1. **Translation Key Structure**

Use consistent, hierarchical naming:

```json
{
  "section": {
    "subsection": {
      "item": "Text"
    }
  }
}
```

Examples:

- `"products.addToCart"` - Product section, add to cart
- `"account.formLabels.fullName"` - Account section, form labels
- `"checkout.completeAddress"` - Checkout section
- `"errors.404"` - Errors section

### 2. **Using Translation with Variables**

**With Fallback (if key missing):**

```jsx
{
  t("nav.home", "Home");
} // Falls back to "Home" if key not found
```

**With Variables:**

```jsx
{
  t("products.showing", "Showing {{count}} items", { count: 10 });
}
```

Then in JSON:

```json
{
  "products": {
    "showing": "Showing {{count}} items"
  }
}
```

### 3. **Dynamic Category/Product Names**

For API data that shouldn't be hardcoded:

```jsx
// Don't translate API data directly
const categoryName = category.name; // Use as-is from API

// But translate UI labels around it
<label>
  {t("products.category")}: {categoryName}
</label>;
```

### 4. **Numbers and Formatting**

```jsx
// Dates - let i18n handle formatting
const date = new Date().toLocaleDateString(
  i18n.language === "gu" ? "gu-IN" : "en-IN",
);

// Numbers
{
  Number(price).toLocaleString(i18n.language === "gu" ? "gu-IN" : "en-IN");
}
```

### 5. **Conditional Text**

```jsx
// Plurals
{
  itemCount;
}
{
  itemCount > 1 ? t("account.items") : t("account.item");
}

// Status
<span>{t(`account.status.${order.status}`)}</span>;
```

---

## 🔍 Testing Language Switch

1. **Open app** - Check initial language (should load from localStorage or default to English)
2. **Click language button** - Should switch all text instantly
3. **Refresh page** - Language should persist (from localStorage)
4. **Check browser console** - No missing translation warnings

### Common Warnings to Fix:

```
i18next::translator: key "account.myProfile" for languages "gu" missing
```

↑ This means the key exists in en.json but not gu.json

---

## 📝 Translation File Structure Reference

**File**: `src/locales/en.json` & `src/locales/gu.json`

```json
{
  "nav": { ... },
  "auth": { ... },
  "products": { ... },
  "checkout": { ... },
  "account": { ... },
  "artist": { ... },
  "admin": { ... },
  "cart": { ... },
  "errors": { ... },
  "common": { ... }
}
```

---

## 🚀 Step-by-Step: Add Translation to a Component

### Example: Update ProductCard Component

1. **Find hardcoded text:**

   ```jsx
   <button>Add to Cart</button>
   <button>View Details</button>
   <span>Out of Stock</span>
   ```

2. **Import useTranslation:**

   ```jsx
   import { useTranslation } from "react-i18next";

   export default function ProductCard() {
     const { t } = useTranslation();
     // ...
   }
   ```

3. **Replace with t() calls:**

   ```jsx
   <button>{t("products.addToCart")}</button>
   <button>{t("products.viewDetails")}</button>
   <span>{t("products.outOfStock")}</span>
   ```

4. **Add to both JSON files:**

   `en.json`:

   ```json
   "products": {
     "addToCart": "Add to Cart",
     "viewDetails": "View Details",
     "outOfStock": "Out of Stock"
   }
   ```

   `gu.json`:

   ```json
   "products": {
     "addToCart": "કાર્ટમાં ઉમેરો",
     "viewDetails": "વિવરણ જુઓ",
     "outOfStock": "સ્ટોકમાં નથી"
   }
   ```

5. **Test:**
   - Run the app
   - Toggle language button
   - Text should change instantly
   - No console errors

---

## ✨ Pro Tips

### 1. **Use i18n Namespaces for Large Projects**

```jsx
const { t } = useTranslation("products"); // Scoped to products namespace
```

### 2. **Create Helper Hook for i18n + Language**

```jsx
// useAppLanguage.js
import { useTranslation } from "react-i18next";
import { useLanguage } from "../context/LanguageContext";

export const useAppLanguage = () => {
  const { t } = useTranslation();
  const { language, toggleLanguage } = useLanguage();
  return { t, language, toggleLanguage };
};

// Usage in component:
const { t, language } = useAppLanguage();
```

### 3. **Batch Update Components**

For components sharing similar keys, update them together:

- Update all form labels together
- Update all button texts together
- Update all error messages together

### 4. **Use Browser DevTools**

In Chrome DevTools Network tab, you can see which JSON language file is loaded. Check if both `en.json` and `gu.json` are properly bundled.

---

## 🐛 Troubleshooting

### Problem: Text not translating

**Solution**: Check browser console for missing keys. Add missing keys to both en.json AND gu.json.

### Problem: Language not persisting after refresh

**Solution**: Check localStorage in DevTools. i18n.js saves to both `lang` and `hk-lang` keys.

### Problem: Button click doesn't change language

**Solution**: Make sure component uses `useLanguage()` hook from LanguageContext, not just `useTranslation()`.

### Problem: Some text in English, some in Gujarati mixed

**Solution**: Check if you're using both `useTranslation()` and `useLanguage()`. Be consistent with one approach.

---

## 📞 Questions?

Refer to:

- i18next docs: https://www.i18next.com/
- React-i18next: https://react.i18next.com/
- This project's existing components as examples

---

**Last Updated**: May 5, 2026
**Version**: 1.0
