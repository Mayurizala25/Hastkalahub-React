const getRawUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || localStorage.getItem('userData') || 'null');
  } catch {
    return null;
  }
};

const getUserKey = () => {
  const raw = getRawUser();
  const explicitId = localStorage.getItem('userId');
  return explicitId || raw?._id || raw?.id || 'guest';
};

const cartKey = () => `hkh_cart_${getUserKey()}`;
const wishlistKey = () => `hkh_wishlist_${getUserKey()}`;

const emitCart = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('hkh-cart-updated'));
  }
};

const emitWishlist = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('hkh-wishlist-updated'));
  }
};

export const shopStorage = {
  getCart() {
    try {
      return JSON.parse(localStorage.getItem(cartKey()) || '[]');
    } catch {
      return [];
    }
  },

  setCart(items) {
    localStorage.setItem(cartKey(), JSON.stringify(items));
    emitCart();
  },

  addToCart(product, quantity = 1) {
    const current = this.getCart();
    const index = current.findIndex((row) => row.productId === product._id);

    if (index >= 0) {
      current[index].quantity += quantity;
    } else {
      current.push({
        productId: product._id,
        quantity,
        product,
      });
    }

    this.setCart(current);
    return current;
  },

  updateCartQuantity(productId, quantity) {
    const current = this.getCart();
    const next = current
      .map((row) => (row.productId === productId ? { ...row, quantity } : row))
      .filter((row) => row.quantity > 0);

    this.setCart(next);
    return next;
  },

  removeFromCart(productId) {
    const current = this.getCart();
    const next = current.filter((row) => row.productId !== productId);
    this.setCart(next);
    return next;
  },

  clearCart() {
    this.setCart([]);
  },

  getCartCount() {
    return this.getCart().reduce((sum, row) => sum + Number(row.quantity || 0), 0);
  },

  getCartTotal() {
    return this.getCart().reduce((sum, row) => sum + Number(row.product?.price || 0) * Number(row.quantity || 0), 0);
  },

  getWishlist() {
    try {
      return JSON.parse(localStorage.getItem(wishlistKey()) || '[]');
    } catch {
      return [];
    }
  },

  getWishlistCount() {
    return this.getWishlist().length;
  },

  setWishlist(items) {
    localStorage.setItem(wishlistKey(), JSON.stringify(items));
    emitWishlist();
  },

  isWishlisted(productId) {
    return this.getWishlist().includes(productId);
  },

  toggleWishlist(productId) {
    const list = this.getWishlist();
    const exists = list.includes(productId);
    const next = exists ? list.filter((id) => id !== productId) : [...list, productId];
    this.setWishlist(next);
    return { wishlisted: !exists, items: next };
  },
};

export default shopStorage;
