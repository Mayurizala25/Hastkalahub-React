const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const sanitizeString = (value = '') => value.toString().trim();

const normalizeEmail = (email = '') => sanitizeString(email).toLowerCase();

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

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

const validatePassword = (password) => {
  if (!password || password.length < 8) return 'Password must be at least 8 characters long';
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number';
  return '';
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

const sendOtpEmail = async ({ to, otp, purpose }) => {
  const smtp = getSmtpConfig();
  const transporter = getTransporter();

  const title = purpose === 'register' ? 'Verify your HastKalaHub account' : 'Reset your HastKalaHub password';
  const action = purpose === 'register' ? 'complete your registration' : 'reset your password';

  await transporter.sendMail({
    from: smtp.from,
    to,
    subject: title,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color:#6B0F1A; margin:0 0 12px;">HastKalaHub OTP Verification</h2>
        <p style="font-size:14px; color:#333;">Use the OTP below to ${action}. It expires in 10 minutes.</p>
        <div style="font-size:28px; letter-spacing:4px; font-weight:700; color:#6B0F1A; margin:18px 0;">${otp}</div>
        <p style="font-size:13px; color:#666; margin:0;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
};

const handleEmailConfigError = (res, error, otp, defaultMessage) => {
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

  console.warn(`${defaultMessage} OTP email send failed (${error.message}). Development OTP fallback: ${otp}`);
  res.status(200).json({
    success: true,
    message: 'Email delivery is unavailable in development. Using OTP fallback.',
    devOtp: otp,
  });
  return true;
};

const buildToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role || 'user' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '1d' }
  );

const setAuthCookie = (res, token, rememberMe = false) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000,
  });
};

const checkEmailAvailability = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }

    const existingUser = await User.findOne({ email }).select('_id');
    res.json({
      success: true,
      available: !existingUser,
      message: existingUser ? 'Email already exists' : 'Email is available',
    });
  } catch (error) {
    console.error('Check email error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Register User
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, phone, gender, address, city, state, zip, role, craftCategory, experienceYears } = req.body;
    const cleanName = sanitizeString(name);
    const cleanEmail = normalizeEmail(email);
    const cleanGender = sanitizeString(gender).toLowerCase();
    const cleanPhone = sanitizeString(phone).replace(/\D/g, '');
    const cleanRole = sanitizeString(role || 'user').toLowerCase();

    if (!cleanName || !cleanEmail || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and confirm password are required' });
    }

    // Public registration should only allow user/artist.
    if (!['user', 'artist'].includes(cleanRole)) {
      return res.status(400).json({ success: false, message: 'Role must be user or artist' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match' });
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: 'Phone must be 10 digits' });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = generateOtp();
    const otpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);

    const payload = {
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      phone: cleanPhone,
      gender: cleanGender || 'other',
      address: sanitizeString(address),
      city: sanitizeString(city),
      state: sanitizeString(state),
      zip: sanitizeString(zip).replace(/\D/g, ''),
      role: cleanRole,
      status: 'active',
      isVerified: false,
      otp,
      otpExpiry,
      otpCode: otp,
      otpExpiresAt: otpExpiry,
      otpAttempts: 0,
      otpPurpose: 'register',
    };

    // Add artist-specific fields if registering as artist
    if (cleanRole === 'artist') {
      payload.craftCategory = sanitizeString(craftCategory || '');
      payload.bio = sanitizeString(req.body.bio || '');
      payload.profileImage = sanitizeString(req.body.profileImage || '');
      payload.portfolioImages = Array.isArray(req.body.portfolioImages)
        ? req.body.portfolioImages.map((image) => sanitizeString(image)).filter(Boolean)
        : [];
      payload.socialLinks = {
        instagram: sanitizeString(req.body?.socialLinks?.instagram || req.body.instagram || ''),
        website: sanitizeString(req.body?.socialLinks?.website || req.body.website || ''),
      };
      payload.contactInfo = {
        phone: sanitizeString(req.body?.contactInfo?.phone || phone || ''),
        email: cleanEmail,
        whatsapp: sanitizeString(req.body?.contactInfo?.whatsapp || req.body.whatsapp || phone || ''),
      };
      payload.experienceYears = Number(experienceYears || 0);
    }

    const user = await User.create(payload);

    try {
      await sendOtpEmail({ to: cleanEmail, otp, purpose: 'register' });
    } catch (error) {
      if (!handleEmailConfigError(res, error, otp, 'Registration OTP fallback:')) {
        console.error('Registration OTP send failed:', error);
        return res.status(500).json({ success: false, message: 'Failed to send verification OTP' });
      }
      return;
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please verify the OTP sent to your email.',
      userId: user._id,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Login User
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;
    const normalizedEmail = normalizeEmail(email);
    const normalizedPassword = sanitizeString(password);

    if (!normalizedEmail || !normalizedPassword) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(normalizedPassword, user.password);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ success: false, message: 'Account not verified' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Account blocked' });
    }

    const token = buildToken(user);
    setAuthCookie(res, token, Boolean(rememberMe));

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        isVerified: user.isVerified,
        phone: user.phone,
        gender: user.gender,
        address: user.address,
        city: user.city,
        state: user.state,
        zip: user.zip,
        craftCategory: user.craftCategory,
        bio: user.bio,
        profileImage: user.profileImage,
        portfolioImages: user.portfolioImages,
        socialLinks: user.socialLinks,
        contactInfo: user.contactInfo,
        experienceYears: user.experienceYears,
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const verifyRegistrationOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = sanitizeString(req.body.otp);

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.otpPurpose !== 'register') {
      return res.status(400).json({ success: false, message: 'Registration OTP not requested' });
    }

    const storedOtp = user.otp || user.otpCode;
    const storedExpiry = user.otpExpiry || user.otpExpiresAt;

    if (!storedOtp || !storedExpiry || storedExpiry < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP expired. Please request a new OTP' });
    }

    if (user.otpAttempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ success: false, message: 'Maximum OTP attempts exceeded. Please request a new OTP' });
    }

    if (storedOtp !== otp) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;
    user.otpCode = null;
    user.otpExpiresAt = null;
    user.otpAttempts = 0;
    user.otpPurpose = null;
    
    // Unified flow: account becomes active only after OTP verification
    user.status = 'active';
    
    await user.save();

    res.json({ success: true, message: 'Email verified successfully. You can now login.' });
  } catch (error) {
    console.error('Verify registration OTP error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const resendOtp = async (req, res) => {
  let currentOtp = '';
  try {
    const email = normalizeEmail(req.body.email);
    const purpose = sanitizeString(req.body.purpose || 'register');

    if (!email || !['register', 'reset'].includes(purpose)) {
      return res.status(400).json({ success: false, message: 'Valid email and purpose are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (purpose === 'register' && user.isVerified) {
      return res.status(400).json({ success: false, message: 'Account is already verified' });
    }

    const otp = generateOtp();
    currentOtp = otp;
    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
    user.otpCode = otp;
    user.otpExpiresAt = user.otpExpiry;
    user.otpAttempts = 0;
    user.otpPurpose = purpose;
    await user.save();

    await sendOtpEmail({ to: email, otp, purpose });
    res.json({ success: true, message: 'OTP resent successfully' });
  } catch (error) {
    console.error('Resend OTP error:', error);
    if (handleEmailConfigError(res, error, currentOtp, 'Resend OTP fallback:')) {
      return;
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const forgotPassword = async (req, res) => {
  let currentOtp = '';
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const otp = generateOtp();
    currentOtp = otp;
    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
    user.otpCode = otp;
    user.otpExpiresAt = user.otpExpiry;
    user.otpAttempts = 0;
    user.otpPurpose = 'reset';
    await user.save();

    await sendOtpEmail({ to: email, otp, purpose: 'reset' });
    res.json({ success: true, message: 'OTP sent for password reset' });
  } catch (error) {
    console.error('Forgot password error:', error);
    if (handleEmailConfigError(res, error, currentOtp, 'Forgot password OTP fallback:')) {
      return;
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const verifyForgotPasswordOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = sanitizeString(req.body.otp);

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.otpPurpose !== 'reset') {
      return res.status(400).json({ success: false, message: 'Reset OTP not requested' });
    }

    const storedOtp = user.otp || user.otpCode;
    const storedExpiry = user.otpExpiry || user.otpExpiresAt;

    if (!storedOtp || !storedExpiry || storedExpiry < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP expired. Please request a new OTP' });
    }

    if (user.otpAttempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ success: false, message: 'Maximum OTP attempts exceeded. Please request a new OTP' });
    }

    if (storedOtp !== otp) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    user.otpAttempts = 0;
    await user.save();

    res.json({ success: true, message: 'OTP verified. You can reset your password now.' });
  } catch (error) {
    console.error('Verify forgot OTP error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = sanitizeString(req.body.otp);
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;

    if (!email || !otp || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const storedOtp = user.otp || user.otpCode;
    const storedExpiry = user.otpExpiry || user.otpExpiresAt;

    if (user.otpPurpose !== 'reset' || storedOtp !== otp || !storedExpiry || storedExpiry < new Date()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    user.password = await bcrypt.hash(password, 12);
    user.otp = null;
    user.otpExpiry = null;
    user.otpCode = null;
    user.otpExpiresAt = null;
    user.otpAttempts = 0;
    user.otpPurpose = null;
    await user.save();

    res.json({ success: true, message: 'Password reset successful. Please login.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const allowedFields = ['name', 'phone', 'gender', 'address', 'city', 'state', 'zip'];
    const updates = {};

    allowedFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = sanitizeString(req.body[field]);
      }
    });

    if (updates.phone) {
      updates.phone = updates.phone.replace(/\D/g, '');
      if (!/^\d{10}$/.test(updates.phone)) {
        return res.status(400).json({ success: false, message: 'Phone must be 10 digits' });
      }
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    }).select('-password -otpCode -otpExpiresAt -otpAttempts');

    res.json({ success: true, data: user, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const logoutUser = async (req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out successfully' });
};

module.exports = {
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
};