/* eslint-env node */
/* global require, process */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const TEST_EMAIL = 'jenishamehta@gmail.com';

const normalize = (value) => String(value || '').trim();

const preferredTitles = [
  'Resin Art Coasters Set',
  'Woven Wall Hanging',
  'Abstract Canvas Painting',
  'Clay Pottery Vase',
  'Hand Embroidered Clutch',
];

const pickProduct = async () => {
  for (const title of preferredTitles) {
    const product = await Product.findOne({
      title,
      approvalStatus: 'approved',
      isActive: true,
      stock: { $gte: 1 },
    });

    if (product) return product;
  }

  return Product.findOne({ approvalStatus: 'approved', isActive: true, stock: { $gte: 1 } });
};

(async () => {
  if (!MONGO_URI) {
    console.error('MONGO missing');
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);

  const user = await User.findOne({ email: TEST_EMAIL, role: 'user' });
  if (!user) {
    throw new Error(`Test user not found: ${TEST_EMAIL}`);
  }

  const existingOrderCount = await Order.countDocuments({ userId: user._id });
  if (existingOrderCount > 0) {
    console.log(`Test user already has ${existingOrderCount} order(s). No seed needed.`);
    await mongoose.disconnect();
    process.exit(0);
  }

  const product = await pickProduct();
  if (!product) {
    throw new Error('No approved active product found to seed a COD order');
  }

  const address = normalize(user.address) || `Hastkala House, ${normalize(user.city) || 'Jamnagar'}`;
  const city = normalize(user.city) || 'Jamnagar';
  const state = normalize(user.state) || 'Gujarat';
  const zip = normalize(user.zip) || '361001';
  const phone = normalize(user.phone) || '9000000000';

  const quantity = 1;
  const subtotal = Number(product.price || 0) * quantity;
  const shippingFee = subtotal >= 2000 ? 0 : 99;
  const totalAmount = subtotal + shippingFee;

  const order = await Order.create({
    userId: user._id,
    items: [{
      productId: product._id,
      title: product.title,
      price: Number(product.price || 0),
      quantity,
      image: Array.isArray(product.images) && product.images.length ? product.images[0] : '',
      artistId: product.createdBy || product.artistId,
      categoryId: product.categoryId,
    }],
    shippingAddress: {
      fullName: normalize(user.name) || 'Jenisha',
      phone,
      address,
      city,
      state,
      zip,
    },
    paymentMethod: 'cod',
    status: 'confirmed',
    subtotal,
    shippingFee,
    totalAmount,
  });

  await Product.updateOne({ _id: product._id }, { $inc: { stock: -quantity } });

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        address,
        city,
        state,
        zip,
        status: 'active',
        isVerified: true,
      },
    }
  );

  console.log('Created COD seed order for test user:');
  console.log(`- User: ${user.name} <${user.email}>`);
  console.log(`- Product: ${product.title}`);
  console.log(`- Total: ₹${totalAmount}`);
  console.log(`- Order ID: ${order._id}`);

  await mongoose.disconnect();
  process.exit(0);
})().catch(async (error) => {
  console.error('Seed failed:', error.message);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error(disconnectError.message);
  }
  process.exit(1);
});
