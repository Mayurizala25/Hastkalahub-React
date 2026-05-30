/* eslint-env node */
/* global require, process */
// Detect orders referencing missing products or artists and mark them cancelled
require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

(async () => {
  if (!MONGO_URI) { console.error('MONGO missing'); process.exit(1); }
  await mongoose.connect(MONGO_URI);

  const orders = await Order.find({}).lean();
  const problematic = [];

  for (const o of orders) {
    let bad = false;
    for (const it of o.items) {
      const prod = it.productId ? await Product.findById(it.productId) : null;
      const artist = it.artistId ? await User.findById(it.artistId) : null;
      if (!prod || !artist) {
        bad = true; break;
      }
    }
    if (bad) problematic.push(o);
  }

  console.log('Problematic orders found:', problematic.length);

  const shouldApply = process.argv.includes('--apply');
  if (!shouldApply) {
    // dump list
    const out = problematic.map(o => ({ _id: o._id, userId: o.userId, items: o.items }));
    fs.writeFileSync(path.join(__dirname, 'problematicOrders.json'), JSON.stringify(out, null, 2));
    console.log('Dry run: dumped problematicOrders.json');
    await mongoose.disconnect();
    process.exit(0);
  }

  for (const o of problematic) {
    await Order.updateOne({ _id: o._id }, { $set: { status: 'cancelled', orphaned: true } });
    console.log('Marked cancelled:', o._id.toString());
  }

  console.log('Applied fixes for', problematic.length, 'orders');
  await mongoose.disconnect();
  process.exit(0);
})();
