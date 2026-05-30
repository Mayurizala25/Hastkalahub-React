const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const Product = require('../models/Product');
const Category = require('../models/Category');

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const normalizeEmail = (email = '') => email.toString().trim().toLowerCase();

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

const validatePassword = (password) => {
  if (!password || password.length < 8) return 'Password must be at least 8 characters long';
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number';
  return '';
};

const getSmtpConfig = () => {
  const service = process.env.EMAIL_SERVICE || process.env.SMTP_SERVICE || 'gmail';
  const host = process.env.SMTP_HOST || process.env.EMAIL_HOST || process.env.MAIL_HOST || '';
  const user = process.env.EMAIL || process.env.EMAIL_USER || process.env.SMTP_USER || process.env.MAIL_USER || '';
  const pass = process.env.APP_PASSWORD || process.env.EMAIL_APP_PASSWORD || process.env.SMTP_PASS || process.env.EMAIL_PASS || process.env.MAIL_PASS || '';
  const from = process.env.EMAIL_FROM || process.env.SMTP_FROM || process.env.MAIL_FROM || user;

  return {
    service,
    host,
    user,
    pass,
    from,
    port: Number(process.env.SMTP_PORT || process.env.EMAIL_PORT || process.env.MAIL_PORT || 587),
    secure: (process.env.SMTP_SECURE || process.env.EMAIL_SECURE || process.env.MAIL_SECURE || 'false') === 'true',
  };
};

const getTransporter = () => {
  const smtp = getSmtpConfig();

  if (!smtp.user || !smtp.pass) {
    const error = new Error('Email service is not configured. Add EMAIL and APP_PASSWORD (or SMTP_HOST, SMTP_USER, SMTP_PASS) in backend/.env');
    error.code = 'EMAIL_NOT_CONFIGURED';
    throw error;
  }

  if (!smtp.host && smtp.service === 'gmail') {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });
  }

  if (!smtp.host) {
    const error = new Error('SMTP_HOST is required when not using Gmail service');
    error.code = 'EMAIL_NOT_CONFIGURED';
    throw error;
  }

  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });
};

const sendAdminOtpEmail = async ({ to, otp }) => {
  const smtp = getSmtpConfig();
  const transporter = getTransporter();

  await transporter.sendMail({
    from: smtp.from,
    to,
    subject: 'HastKalaHub Admin Password Reset OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color:#6B0F1A; margin:0 0 12px;">Admin Password Reset</h2>
        <p style="font-size:14px; color:#333;">Use the OTP below to reset your admin password. It expires in 10 minutes.</p>
        <div style="font-size:28px; letter-spacing:4px; font-weight:700; color:#6B0F1A; margin:18px 0;">${otp}</div>
        <p style="font-size:13px; color:#666; margin:0;">If you did not request this, ignore this email.</p>
      </div>
    `,
  });
};

const handleEmailConfigError = (res, error, otp) => {
  if (process.env.NODE_ENV === 'production') {
    if (error.code === 'EMAIL_NOT_CONFIGURED') {
      res.status(500).json({ success: false, message: error.message });
      return true;
    }
    return false;
  }

  if (!otp) {
    return true;
  }

  console.warn(`Admin OTP email send failed (${error.message}). Development OTP fallback: ${otp}`);
  res.status(200).json({
    success: true,
    message: 'Email delivery is unavailable in development. Using OTP fallback.',
    devOtp: otp,
  });
  return true;
};

const sanitizeString = (value = '') => value.toString().trim();
const safeUserProjection = '-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose';
const normalizeStatus = (status = 'active') => {
  const value = String(status).toLowerCase();
  return ['active', 'blocked'].includes(value) ? value : 'active';
};

const normalizeGender = (gender = 'other') => {
  const value = String(gender).toLowerCase();
  return ['male', 'female', 'other'].includes(value) ? value : 'other';
};

// @desc    Admin Login (unified user collection)
// @route   POST /api/admin/login
// @access  Public
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedPassword = sanitizeString(password);

    if (!email || !normalizedPassword) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const admin = await User.findOne({ email: normalizeEmail(email), role: 'admin' });

    if (!admin) {
      return res.status(401).json({ message: 'Admin not found' });
    }

    const isMatch = await bcrypt.compare(normalizedPassword, admin.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!admin.isVerified) {
      return res.status(403).json({ message: 'Account not verified' });
    }

    if (admin.status !== 'active') {
      return res.status(403).json({ message: 'Account blocked' });
    }

    const token = jwt.sign(
      { id: admin._id, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '1d' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      token,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        status: admin.status,
        isVerified: admin.isVerified,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Send forgot password OTP for admin
// @route   POST /api/admin/forgot-password
// @access  Public
const forgotPasswordAdmin = async (req, res) => {
  let currentOtp = '';

  try {
    const email = normalizeEmail(req.body.email);
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const admin = await User.findOne({ email, role: 'admin' });
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }

    const otp = generateOtp();
    currentOtp = otp;
    admin.otp = otp;
    admin.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
    admin.otpCode = otp;
    admin.otpExpiresAt = admin.otpExpiry;
    admin.otpAttempts = 0;
    admin.otpPurpose = 'reset';
    await admin.save();

    await sendAdminOtpEmail({ to: email, otp });
    res.json({ success: true, message: 'OTP sent to your email' });
  } catch (error) {
    console.error('Admin forgot password error:', error);
    if (handleEmailConfigError(res, error, currentOtp)) {
      return;
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Verify admin reset OTP
// @route   POST /api/admin/verify-otp
// @access  Public
const verifyAdminOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = sanitizeString(req.body.otp);

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required' });
    }

    const admin = await User.findOne({ email, role: 'admin' });
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }

    if (admin.otpPurpose !== 'reset') {
      return res.status(400).json({ success: false, message: 'Reset OTP not requested' });
    }

    const storedOtp = admin.otp || admin.otpCode;
    const storedExpiry = admin.otpExpiry || admin.otpExpiresAt;

    if (!storedOtp || !storedExpiry || storedExpiry < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP expired. Please request a new OTP' });
    }

    if (admin.otpAttempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ success: false, message: 'Maximum OTP attempts exceeded. Please request a new OTP' });
    }

    if (storedOtp !== otp) {
      admin.otpAttempts += 1;
      await admin.save();
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    admin.otpAttempts = 0;
    await admin.save();

    res.json({ success: true, message: 'OTP verified successfully' });
  } catch (error) {
    console.error('Admin verify OTP error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Reset admin password
// @route   POST /api/admin/reset-password
// @access  Public
const resetAdminPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = sanitizeString(req.body.otp);
    const password = req.body.password;

    if (!email || !otp || !password) {
      return res.status(400).json({ success: false, message: 'Email, OTP and password are required' });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    const admin = await User.findOne({ email, role: 'admin' });
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }

    if (
      admin.otpPurpose !== 'reset' ||
      !(admin.otp || admin.otpCode) ||
      !(admin.otpExpiry || admin.otpExpiresAt) ||
      (admin.otpExpiry || admin.otpExpiresAt) < new Date() ||
      (admin.otp || admin.otpCode) !== otp
    ) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    admin.password = await bcrypt.hash(password, 12);
    admin.otp = null;
    admin.otpExpiry = null;
    admin.otpCode = null;
    admin.otpExpiresAt = null;
    admin.otpAttempts = 0;
    admin.otpPurpose = null;
    await admin.save();

    res.json({ success: true, message: 'Password reset successful. Please login.' });
  } catch (error) {
    console.error('Admin reset password error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get Admin Dashboard (Protected)
// @route   GET /api/admin/dashboard
// @access  Private (Admin only)
const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalArtists,
      activeArtists,
      blockedArtists,
      totalProducts,
      pendingProducts,
      approvedProducts,
      totalCategories,
      activeCategories,
      activeUsers,
      blockedUsers,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'artist' }),
      User.countDocuments({ role: 'artist', status: 'active' }),
      User.countDocuments({ role: 'artist', status: 'blocked' }),
      Product.countDocuments({}),
      Product.countDocuments({ approvalStatus: 'pending' }),
      Product.countDocuments({ approvalStatus: 'approved' }),
      Category.countDocuments({}),
      Category.countDocuments({ isActive: true }),
      User.countDocuments({ status: 'active', role: { $in: ['user', 'artist'] } }),
      User.countDocuments({ status: 'blocked', role: { $in: ['user', 'artist'] } }),
    ]);

    res.json({
      success: true,
      data: {
        message: 'Welcome to admin dashboard',
        admin: req.user,
        stats: {
          totalUsers,
          totalArtists,
          activeArtists,
          blockedArtists,
          totalProducts,
          pendingProducts,
          approvedProducts,
          totalCategories,
          activeCategories,
          activeUsers,
          blockedUsers,
        },
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getAdminUsers = async (req, res) => {
  try {
    const query = { role: { $in: ['user', 'artist'] } };

    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { city: { $regex: req.query.search, $options: 'i' } },
        { craftCategory: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    if (req.query.role && ['user', 'artist'].includes(String(req.query.role).toLowerCase())) {
      query.role = String(req.query.role).toLowerCase();
    }

    if (req.query.status && ['active', 'blocked'].includes(String(req.query.status).toLowerCase())) {
      query.status = String(req.query.status).toLowerCase();
    }

    if (req.query.city) {
      query.city = { $regex: req.query.city, $options: 'i' };
    }

    if (req.query.craftCategory) {
      query.craftCategory = { $regex: req.query.craftCategory, $options: 'i' };
    }

    const users = await User.find(query)
      .select('-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: users });
  } catch (error) {
    console.error('Get admin users error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getAllArtists = async (req, res) => {
  try {
    const query = { role: 'artist' };
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { city: { $regex: req.query.search, $options: 'i' } },
        { craftCategory: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    if (req.query.status && ['active', 'blocked'].includes(String(req.query.status).toLowerCase())) {
      query.status = String(req.query.status).toLowerCase();
    }

    if (req.query.city) {
      query.city = { $regex: req.query.city, $options: 'i' };
    }

    if (req.query.craftCategory) {
      query.craftCategory = { $regex: req.query.craftCategory, $options: 'i' };
    }

    const artists = await User.find(query)
      .select('-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose')
      .sort({ createdAt: -1 });
    
    res.json({ success: true, data: artists });
  } catch (error) {
    console.error('Get artists error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (targetUser.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin status cannot be updated' });
    }

    if (status && !['active', 'blocked'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be active or blocked' });
    }

    const nextStatus = status || (targetUser.status === 'active' ? 'blocked' : 'active');
    targetUser.status = nextStatus;
    await targetUser.save();

    const safeUser = await User.findById(targetUser._id).select(safeUserProjection);
    res.json({ success: true, data: safeUser, message: `${targetUser.role === 'artist' ? 'Artist' : 'User'} ${nextStatus === 'active' ? 'unblocked' : 'blocked'} successfully` });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const reviewProductByAdmin = async (req, res, approvalStatus) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const update = { approvalStatus };

    if (Object.prototype.hasOwnProperty.call(req.body, 'isActive')) {
      update.isActive = Boolean(req.body.isActive);
    } else if (approvalStatus === 'approved') {
      update.isActive = true;
    }

    const updatedProduct = await Product.findByIdAndUpdate(product._id, update, { new: true })
      .populate('categoryId', 'name')
      .populate('createdBy', 'name email role craftCategory bio phone socialLinks contactInfo')
      .populate('artistId', 'name email role craftCategory bio phone socialLinks contactInfo');

    return res.json({ success: true, data: updatedProduct, message: `Product ${approvalStatus}` });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

const approveProductByAdmin = (req, res) => reviewProductByAdmin(req, res, 'approved');
const rejectProductByAdmin = (req, res) => reviewProductByAdmin(req, res, 'rejected');

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, city, state, zip, address, craftCategory, experienceYears, status, gender } = req.body;

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (targetUser.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin profile cannot be updated from this endpoint' });
    }

    // Update allowed fields
    if (name) targetUser.name = name.trim();
    if (email) targetUser.email = email.trim().toLowerCase();
    if (phone) targetUser.phone = phone.trim();
    if (address) targetUser.address = address.trim();
    if (city) targetUser.city = city.trim();
    if (state) targetUser.state = state.trim();
    if (zip) targetUser.zip = zip.trim();
    if (gender) targetUser.gender = normalizeGender(gender);
    if (status) targetUser.status = normalizeStatus(status);
    if (targetUser.role === 'artist') {
      if (craftCategory) targetUser.craftCategory = craftCategory.trim();
      if (experienceYears !== undefined) targetUser.experienceYears = Number(experienceYears);
    }

    await targetUser.save();

    const safeUser = await User.findById(targetUser._id).select(safeUserProjection);
    res.json({ success: true, data: safeUser, message: `${targetUser.role === 'artist' ? 'Artist' : 'User'} updated successfully` });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Only admins can delete users through admin panel
    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot delete admin users' });
    }

    await User.findByIdAndDelete(user._id);

    res.json({ success: true, message: `${user.role === 'artist' ? 'Artist' : 'User'} deleted successfully` });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Backward-compatible aliases
const getAdminArtists = getAllArtists;
const updateArtistStatusByAdmin = updateStatus;
const updateArtistByAdmin = updateUser;
const deleteUserByAdmin = deleteUser;

module.exports = {
  loginAdmin,
  forgotPasswordAdmin,
  verifyAdminOtp,
  resetAdminPassword,
  getAdminDashboard,
  getAdminUsers,
  getAllArtists,
  updateUser,
  deleteUser,
  updateStatus,
  getAdminArtists,
  updateArtistStatusByAdmin,
  updateArtistByAdmin,
  deleteUserByAdmin,
  approveProductByAdmin,
  rejectProductByAdmin,
};