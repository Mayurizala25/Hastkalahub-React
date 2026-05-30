const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
require('dotenv').config();

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected for seeding');
  } catch (error) {
    console.error('Database connection error:', error.message);
    process.exit(1);
  }
};

const seedAdmin = async () => {
  try {
    const adminEmail = 'admin@hastkalahub.com';
    const adminPassword = 'admin123';

    // Always hash once so we can upsert/reset predictably for local development.
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminEmail, role: 'admin' });
    if (existingAdmin) {
      existingAdmin.name = existingAdmin.name || 'HastKalaHub Admin';
      existingAdmin.password = hashedPassword;
      existingAdmin.phone = existingAdmin.phone || '9999999999';
      existingAdmin.gender = existingAdmin.gender || 'other';
      existingAdmin.status = 'active';
      existingAdmin.isVerified = true;
      existingAdmin.otpCode = null;
      existingAdmin.otpExpiresAt = null;
      existingAdmin.otpAttempts = 0;
      existingAdmin.otpPurpose = null;
      await existingAdmin.save();

      console.log('Existing admin updated successfully');
      console.log('Email: admin@hastkalahub.com');
      console.log('Password: admin123');
      process.exit(0);
    }

    // Create admin
    const admin = new User({
      name: 'HastKalaHub Admin',
      email: adminEmail,
      password: hashedPassword,
      phone: '9999999999',
      gender: 'other',
      role: 'admin',
      status: 'active',
      isVerified: true,
      otpCode: null,
      otpExpiresAt: null,
      otpAttempts: 0,
      otpPurpose: null,
    });

    await admin.save();
    console.log('Default admin created successfully');
    console.log('Email: admin@hastkalahub.com');
    console.log('Password: admin123');
  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    mongoose.connection.close();
    process.exit(0);
  }
};

// Run the seed function
connectDB().then(() => {
  seedAdmin();
});