const User = require('../models/User');
const bcrypt = require('bcryptjs');

const normalizeRole = (role = 'user') => {
  const value = String(role).toLowerCase();
  if (['user', 'artist'].includes(value)) return value;
  return 'user';
};

const normalizeStatus = (status = 'active') => {
  const value = String(status).toLowerCase();
  return ['active', 'blocked'].includes(value) ? value : 'active';
};

const normalizeGender = (gender = 'other') => {
  const value = String(gender).toLowerCase();
  return ['male', 'female', 'other'].includes(value) ? value : 'other';
};

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin only)
const getUsers = async (req, res) => {
  try {
    const { search, page = 1, limit } = req.query;

    // Build query - only return regular users for Manage Users
    let query = { role: 'user' };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const userQuery = User.find(query)
      .select('-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose')
      .sort({ createdAt: -1 });

    // If no limit is provided, return full list to support admin table sync.
    if (limit !== undefined) {
      const parsedLimit = parseInt(limit, 10);
      const parsedPage = parseInt(page, 10);
      const skip = (parsedPage - 1) * parsedLimit;
      userQuery.skip(skip).limit(parsedLimit);
    }

    const users = await userQuery;

    const total = await User.countDocuments(query);
    const parsedLimit = limit !== undefined ? parseInt(limit, 10) : total;
    const parsedPage = limit !== undefined ? parseInt(page, 10) : 1;

    res.json({
      success: true,
      data: users,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        pages: limit !== undefined ? Math.ceil(total / parsedLimit) : 1,
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private (Admin only)
const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Get user error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Create new user
// @route   POST /api/users
// @access  Private (Admin only)
const createUser = async (req, res) => {
  try {
    const { name, email, phone, gender, role, city, status } = req.body;

    // Validation
    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and phone are required'
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    const temporaryPassword = req.body.password || `Temp@${Math.floor(100000 + Math.random() * 900000)}`;
    const hashedPassword = await bcrypt.hash(temporaryPassword, 12);

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: String(phone).trim(),
      gender: normalizeGender(gender),
      role: normalizeRole(role),
      city: city ? String(city).trim() : '',
      status: normalizeStatus(status),
      password: hashedPassword,
      isVerified: true,
    });

    const safeUser = await User.findById(user._id)
      .select('-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose');

    res.status(201).json({ success: true, data: safeUser, temporaryPassword: req.body.password ? undefined : temporaryPassword });
  } catch (error) {
    console.error('Create user error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (Admin only)
const updateUser = async (req, res) => {
  try {
    const { name, email, phone, gender, role, city, status } = req.body;

    // Validation
    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and phone are required'
      });
    }

    // Check if email already exists (excluding current user)
    const existingUser = await User.findOne({
      email: email.toLowerCase(),
      _id: { $ne: req.params.id }
    });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: String(phone).trim(),
        gender: normalizeGender(gender),
        role: normalizeRole(role),
        city: city ? String(city).trim() : '',
        status: normalizeStatus(status),
      },
      { new: true, runValidators: true }
    ).select('-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Update user error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
const deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Toggle user status
// @route   PATCH /api/users/:id/status
// @access  Private (Admin only)
const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin status cannot be changed from this endpoint' });
    }

    user.status = user.status === 'active' ? 'blocked' : 'active';
    await user.save();

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Toggle status error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus
};