const express = require('express');
const {
	loginAdmin,
	forgotPasswordAdmin,
	verifyAdminOtp,
	resetAdminPassword,
	getAdminDashboard,
	getAdminUsers,
	getAllArtists,
	updateStatus,
	updateUser,
	deleteUser,
	approveProductByAdmin,
	rejectProductByAdmin,
} = require('../controllers/adminController');
const { getProducts } = require('../controllers/productController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// @route   POST /api/admin/login
// @desc    Admin Login
// @access  Public
router.post('/login', loginAdmin);

// @route   POST /api/admin/forgot-password
// @desc    Send admin forgot-password OTP
// @access  Public
router.post('/forgot-password', forgotPasswordAdmin);

// @route   POST /api/admin/verify-otp
// @desc    Verify admin forgot-password OTP
// @access  Public
router.post('/verify-otp', verifyAdminOtp);

// @route   POST /api/admin/reset-password
// @desc    Reset admin password with OTP
// @access  Public
router.post('/reset-password', resetAdminPassword);

// @route   GET /api/admin/dashboard
// @desc    Get Admin Dashboard
// @access  Private (Admin only)
router.get('/dashboard', authMiddleware(['admin']), getAdminDashboard);

// @route   GET /api/admin/users
// @desc    Admin list all users
// @access  Private (Admin only)
router.get('/users', authMiddleware(['admin']), getAdminUsers);

// @route   GET /api/admin/artists
// @desc    Admin list all artists
// @access  Private (Admin only)
router.get('/artists', authMiddleware(['admin']), getAllArtists);

// @route   GET /api/admin/products
// @desc    Admin list all products
// @access  Private (Admin only)
router.get('/products', authMiddleware(['admin']), getProducts);

// @route   PUT /api/admin/user/:id
// @desc    Admin update artist details
// @access  Private (Admin only)
router.put('/user/:id', authMiddleware(['admin']), updateUser);

// @route   PUT /api/admin/user/:id/status
// @desc    Admin update artist status (toggle active/blocked)
// @access  Private (Admin only)
router.put('/user/:id/status', authMiddleware(['admin']), updateStatus);

// @route   DELETE /api/admin/user/:id
// @desc    Admin delete user (artist or regular user)
// @access  Private (Admin only)
router.delete('/user/:id', authMiddleware(['admin']), deleteUser);

// Legacy aliases for backward compatibility.
router.put('/artist/:id', authMiddleware(['admin']), updateUser);
router.put('/artist-status', authMiddleware(['admin']), updateStatus);
router.put('/block/:id', authMiddleware(['admin']), updateStatus);

router.put('/products/:id/approve', authMiddleware(['admin']), approveProductByAdmin);
router.put('/products/:id/reject', authMiddleware(['admin']), rejectProductByAdmin);

module.exports = router;