const express = require('express');
const { body, validationResult } = require('express-validator');
const {
	checkEmailAvailability,
	registerUser,
	verifyRegistrationOtp,
	resendOtp,
	loginUser,
	forgotPassword,
	verifyForgotPasswordOtp,
	resetPassword,
	getProfile,
	updateProfile,
	logoutUser,
} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

const validateRequest = (req, res, next) => {
	const errors = validationResult(req);
	if (errors.isEmpty()) return next();
	return res.status(400).json({
		success: false,
		message: errors.array()[0].msg,
		errors: errors.array(),
	});
};

// @route   POST /api/auth/check-email
// @desc    Check if email is already used by a verified account
// @access  Public
router.post(
	'/check-email',
	[body('email').trim().isEmail().withMessage('Please provide a valid email address').normalizeEmail()],
	validateRequest,
	checkEmailAvailability
);

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post(
	'/register',
	[
		body('name').trim().notEmpty().withMessage('Name is required'),
		body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
		body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
		body('confirmPassword').notEmpty().withMessage('Confirm password is required'),
		body('phone').notEmpty().withMessage('Phone number is required'),
		body('gender').notEmpty().withMessage('Gender is required'),
		body('address').notEmpty().withMessage('Address is required'),
		body('city').notEmpty().withMessage('City is required'),
		body('state').notEmpty().withMessage('State is required'),
		body('zip').notEmpty().withMessage('PIN code is required'),
		body('role').optional().isIn(['user', 'artist']).withMessage('Invalid role'),
	],
	validateRequest,
	registerUser
);

// @route   POST /api/auth/verify-registration-otp
// @desc    Verify registration OTP
// @access  Public
router.post('/verify-registration-otp', verifyRegistrationOtp);

// @route   POST /api/auth/verify-otp
// @desc    Verify registration OTP (alias)
// @access  Public
router.post('/verify-otp', verifyRegistrationOtp);

// @route   POST /api/auth/resend-otp
// @desc    Resend OTP for registration/reset
// @access  Public
router.post('/resend-otp', resendOtp);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post(
	'/login',
	[
		body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
		body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
	],
	validateRequest,
	loginUser
);

// @route   POST /api/auth/forgot-password
// @desc    Send forgot password OTP
// @access  Public
router.post('/forgot-password', forgotPassword);

// @route   POST /api/auth/verify-forgot-otp
// @desc    Verify forgot password OTP
// @access  Public
router.post('/verify-forgot-otp', verifyForgotPasswordOtp);

// @route   POST /api/auth/verify-reset-otp
// @desc    Verify reset password OTP (alias)
// @access  Public
router.post('/verify-reset-otp', verifyForgotPasswordOtp);

// @route   POST /api/auth/reset-password
// @desc    Reset password using OTP
// @access  Public
router.post('/reset-password', resetPassword);

// @route   GET /api/auth/profile
// @desc    Get logged-in user profile
// @access  Private
router.get('/profile', authMiddleware(['user', 'artist', 'admin']), getProfile);

// @route   PUT /api/auth/profile
// @desc    Update logged-in user profile
// @access  Private
router.put('/profile', authMiddleware(['user', 'artist', 'admin']), updateProfile);

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', authMiddleware(['user', 'artist', 'admin']), logoutUser);

module.exports = router;