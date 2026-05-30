const express = require('express');
const { body } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const {
  createOrder,
  getMyOrders,
  getArtistOrders,
  getAdminOrders,
  updateOrderStatus,
  getOrderDetails,
  getArtistOrderStats,
} = require('../controllers/orderController');

const router = express.Router();

const orderValidation = [
  body('items').isArray({ min: 1 }).withMessage('Cart is empty'),
  body('items.*.productId').notEmpty().withMessage('Invalid productId'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Invalid product quantity'),
  body('paymentMethod').equals('cod').withMessage('Only COD payment is supported'),
  body('shippingAddress.fullName').trim().notEmpty().withMessage('Full name is required'),
  body('shippingAddress.phone').trim().notEmpty().withMessage('Phone is required'),
  body('shippingAddress.address').trim().notEmpty().withMessage('Address is required'),
  body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
  body('shippingAddress.state').trim().notEmpty().withMessage('State is required'),
  body('shippingAddress.zip').trim().notEmpty().withMessage('PIN code is required'),
];

// User/Artist/Admin order endpoints
router.post('/orders', authMiddleware(['user', 'artist', 'admin']), orderValidation, createOrder);
router.post('/user/orders', authMiddleware(['user', 'artist', 'admin']), orderValidation, createOrder);
router.get('/user/orders', authMiddleware(['user', 'artist', 'admin']), getMyOrders);

// Artist order endpoints
router.get('/artist/orders', authMiddleware(['artist', 'admin']), getArtistOrders);
router.get('/artist/orders/stats', authMiddleware(['artist', 'admin']), getArtistOrderStats);
router.patch('/artist/orders/:id/status', authMiddleware(['artist', 'admin']), updateOrderStatus);

// Unified order status update for admin/artist
router.patch('/orders/:id/status', authMiddleware(['artist', 'admin']), updateOrderStatus);

// Admin order endpoints
router.get('/admin/orders', authMiddleware(['admin']), getAdminOrders);
router.patch('/admin/orders/:id', authMiddleware(['artist', 'admin']), updateOrderStatus);

// Get order details (anyone can view if authorized)
router.get('/orders/:id', authMiddleware(['user', 'artist', 'admin']), getOrderDetails);

module.exports = router;