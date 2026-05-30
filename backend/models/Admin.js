const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: 'admin'
  },
  resetPasswordOTP: {
    type: String,
    default: null,
  },
  resetPasswordOTPExpiry: {
    type: Date,
    default: null,
  },
  resetPasswordOTPAttempts: {
    type: Number,
    default: 0,
  },
  resetPasswordOTPVerified: {
    type: Boolean,
    default: false,
  }
}, {
  timestamps: true // This adds createdAt and updatedAt
});

module.exports = mongoose.model('Admin', adminSchema);