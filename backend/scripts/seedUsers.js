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
    console.log('MongoDB Connected for seeding users');
  } catch (error) {
    console.error('Database connection error:', error.message);
    process.exit(1);
  }
};

const seedUsers = async () => {
  try {
    // Check if users already exist
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      console.log('Users already exist, skipping seed');
      process.exit(0);
    }

    // Hash password for all users
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const users = [
      {
        name: "Rahul Patel",
        email: "rahul@gmail.com",
        password: hashedPassword,
        phone: "9876543210",
        gender: "male",
        address: "123 Main St",
        city: "Ahmedabad",
        state: "Gujarat",
        zip: "380001",
        role: "user",
        status: "active",
        isVerified: true
      },
      {
        name: "Neha Shah",
        email: "neha@gmail.com",
        password: hashedPassword,
        phone: "9876543211",
        gender: "female",
        address: "456 Oak Ave",
        city: "Surat",
        state: "Gujarat",
        zip: "395001",
        role: "user",
        status: "active",
        isVerified: true
      },
      {
        name: "Amit Kumar",
        email: "amit@gmail.com",
        password: hashedPassword,
        phone: "9876543212",
        gender: "male",
        address: "789 Pine Rd",
        city: "Mumbai",
        state: "Maharashtra",
        zip: "400001",
        role: "user",
        status: "active",
        isVerified: true
      },
      {
        name: "Priya Desai",
        email: "priya@gmail.com",
        password: hashedPassword,
        phone: "9876543213",
        gender: "female",
        address: "321 Elm St",
        city: "Rajkot",
        state: "Gujarat",
        zip: "360001",
        role: "user",
        status: "active",
        isVerified: true
      },
      {
        name: "Vikram Singh",
        email: "vikram@gmail.com",
        password: hashedPassword,
        phone: "9876543214",
        gender: "male",
        address: "654 Maple Dr",
        city: "Jaipur",
        state: "Rajasthan",
        zip: "302001",
        role: "user",
        status: "active",
        isVerified: true
      }
    ];

    await User.insertMany(users);
    console.log('Sample users created successfully');
    console.log('Default password for all users: password123');
  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    mongoose.connection.close();
    process.exit(0);
  }
};

// Run the seed function
connectDB().then(() => {
  seedUsers();
});