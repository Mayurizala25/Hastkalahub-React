const mongoose = require('mongoose');
require('dotenv').config();
const Order = require('./models/Order');

const generateOrderNumber = () => {
  const prefix = 'HKH';
  const random = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${random}`;
};

async function migrate() {
  await mongoose.connect(process.env.MONGO_URI);
  const orders = await Order.find({ orderNumber: { $exists: false } });
  console.log(`Found ${orders.length} orders without orderNumber`);
  
  for (const order of orders) {
    order.orderNumber = generateOrderNumber();
    await order.save({ validateBeforeSave: false });
    console.log(`Updated order ${order._id} with ${order.orderNumber}`);
  }
  
  process.exit(0);
}

migrate();
