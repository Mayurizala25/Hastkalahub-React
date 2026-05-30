import axios from 'axios';

const API_HOST = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || `http://${API_HOST}:5000/api`;
const AUTH_STORAGE = typeof window !== 'undefined' ? window.sessionStorage : null;

const AUTH_KEYS = [
  'token',
  'user',
  'userRole',
  'userId',
  'userName',
  'userEmail',
  'userData',
  'adminData',
  'artistToken',
  'adminToken',
  'userToken',
  'artistUser',
  'artistName',
  'artistEmail',
  'artistRole',
];

const decodeTokenPayload = (token) => {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload && typeof payload === 'object' ? payload : null;
  } catch {
    return null;
  }
};

const normalizeRole = (role) => {
  const value = String(role || '').toLowerCase();
  if (value === 'customer') return 'user';
  return value;
};

export const clearAuthStorage = () => {
  if (!AUTH_STORAGE) return;
  AUTH_KEYS.forEach((key) => AUTH_STORAGE.removeItem(key));
};

export const saveAuthSession = (token, user) => {
  clearAuthStorage();
  if (!AUTH_STORAGE) return;

  const normalizedRole = normalizeRole(user.role);

  AUTH_STORAGE.setItem('token', token);
  AUTH_STORAGE.setItem('userToken', token);
  AUTH_STORAGE.setItem('user', JSON.stringify(user));
  AUTH_STORAGE.setItem('userData', JSON.stringify(user));
  AUTH_STORAGE.setItem('userRole', normalizedRole);
  AUTH_STORAGE.setItem('userId', user._id || user.id || '');
  AUTH_STORAGE.setItem('userName', user.name || '');
  AUTH_STORAGE.setItem('userEmail', user.email || '');
  if (user.role === 'admin') {
    AUTH_STORAGE.setItem('adminData', JSON.stringify(user));
  }
};

export const getAuthSession = () => {
  if (!AUTH_STORAGE) {
    return { token: null, role: null, user: null };
  }

  const token = AUTH_STORAGE.getItem('userToken') || AUTH_STORAGE.getItem('token');
  const tokenRole = normalizeRole(decodeTokenPayload(token)?.role || null);
  const role = tokenRole || normalizeRole(AUTH_STORAGE.getItem('userRole'));
  const rawUser = AUTH_STORAGE.getItem('user') || AUTH_STORAGE.getItem('userData');

  let user = null;
  try {
    user = rawUser ? JSON.parse(rawUser) : null;
  } catch {
    user = null;
  }

  return { token, role, user };
};

export const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const payload = decodeTokenPayload(token);
    return !payload.exp || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const { token } = getAuthSession();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthEndpoint = ['/auth/login', '/admin/login', '/auth/register', '/auth/forgot-password', '/admin/forgot-password', '/auth/verify-otp', '/auth/reset-password'].some((path) => requestUrl.includes(path));

    if (status === 401 && !isAuthEndpoint) {
      clearAuthStorage();
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname || '/';
        const loginPath = currentPath.startsWith('/admin')
          ? '/admin-login'
          : currentPath.startsWith('/artist')
            ? '/artist-login'
            : '/login';

        if (currentPath !== loginPath) {
          window.location.replace(loginPath);
        }
      }
    }

    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  checkEmailAvailability: (email) => api.post('/auth/check-email', { email }),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  verifyRegistrationOtp: (data) => api.post('/auth/verify-registration-otp', data),
  resendOtp: (data) => api.post('/auth/resend-otp', data),
  login: (data) => api.post('/auth/login', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  verifyForgotOtp: (data) => api.post('/auth/verify-forgot-otp', data),
  verifyResetOtp: (data) => api.post('/auth/verify-reset-otp', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  updateProfile: (data) => api.put('/auth/profile', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
};

export const artistAPI = {
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/artist/me'),
  updateProfile: (data) => api.put('/artist/update-profile', data),
  getProducts: () => api.get('/artist/products'),
  getOrders: () => api.get('/artist/orders'),
  updateOrderStatus: async (id, data) => {
    return api.patch(`/orders/${id}/status`, data);
  },
  addProduct: (data) => api.post('/artist/products', data),
  updateProduct: (id, data) => api.put(`/artist/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/artist/products/${id}`),
  getAll: (params) => api.get('/artist/all', { params }),
};

// User APIs
export const userAPI = {
  getCategories: (params) => api.get('/categories', { params }),
  getProducts: (params) => api.get('/products', { params }),
  getProductDetails: (id) => api.get(`/products/${id}`),
  toggleProductLike: (id) => api.post(`/products/${id}/like`),
  getCart: () => api.get('/user/cart'),
  addToCart: (data) => api.post('/user/cart', data),
  updateCart: (data) => api.put('/user/cart', data),
  removeFromCart: (productId) => api.delete(`/user/cart/${productId}`),
  checkout: (data) => api.post('/orders', data),
  getOrders: () => api.get('/user/orders'),
  contact: (data) => api.post('/user/contact', data),
};

// Artisan APIs
export const artisanAPI = {
  getProfile: () => api.get('/artist/me'),
  updateProfile: (data) => api.put('/artist/update-profile', data),
  addProduct: (data) => api.post('/artist/products', data),
  getProducts: () => api.get('/artist/products'),
  updateProduct: (id, data) => api.put(`/artist/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/artist/products/${id}`),
  getOrders: () => api.get('/user/orders'),
};

export const productAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  toggleLike: (id) => api.post(`/products/${id}/like`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  remove: (id) => api.delete(`/products/${id}`),
  review: (id, data) => api.patch(`/products/${id}/review`, data),
  getMine: () => api.get('/products/my'),
};

export const categoryAPI = {
  getAll: (params) => api.get('/categories', { params }),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`),
};

// Admin APIs
export const adminAPI = {
  login: (data) => api.post('/admin/login', data),
  forgotPassword: (data) => api.post('/admin/forgot-password', data),
  verifyOtp: (data) => api.post('/admin/verify-otp', data),
  resetPassword: (data) => api.post('/admin/reset-password', data),
  getDashboard: () => api.get('/admin/dashboard'),
  getAdminOrders: (params) => api.get('/admin/orders', { params }),
  updateOrderStatus: (id, data) => api.patch(`/orders/${id}/status`, data),
  getAdminUsers: (params) => api.get('/admin/users', { params }),
  getAdminArtists: (params) => api.get('/admin/artists', { params }),
  getAdminProducts: (params) => api.get('/admin/products', { params }),
  getAdminCategories: (params) => api.get('/categories', { params }),
  addCategory: (data) => api.post('/categories', data),
  updateCategory: (id, data) => api.put(`/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/categories/${id}`),
  addProduct: (data) => api.post('/products', data),
  updateProduct: (id, data) => api.put(`/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/products/${id}`),
  reviewProduct: (id, data) => api.patch(`/products/${id}/review`, data),
  updateArtist: (id, data) => api.put(`/admin/user/${id}`, data),
  updateArtistStatus: (id, data) => api.put(`/admin/block/${id}`, data),
  blockArtist: (id, data) => api.put(`/admin/block/${id}`, data),
  deleteAdminUser: (id) => api.delete(`/admin/user/${id}`),
  updateAdminUser: (id, data) => api.put(`/admin/user/${id}`, data),
  updateAdminUserStatus: (id, data) => api.put(`/admin/user/${id}/status`, data),
  deleteAdminManagedUser: (id) => api.delete(`/admin/user/${id}`),
  approveProduct: (id, data = {}) => api.put(`/admin/products/${id}/approve`, data),
  rejectProduct: (id, data = {}) => api.put(`/admin/products/${id}/reject`, data),
  getUsers: (params) => api.get('/users', { params }),
  addUser: (data) => api.post('/users', data),
  updateUser: (id, data) => api.put(`/users/${id}`, data),
  deleteUser: (id) => api.delete(`/users/${id}`),
  toggleUserStatus: (id) => api.patch(`/users/${id}/status`),
  getUser: (id) => api.get(`/users/${id}`),
};

export default api;