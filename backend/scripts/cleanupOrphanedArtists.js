/* eslint-env node */
/* global require, process */
/**
 * Remove leftover old artists with no products.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Artist = require('../models/Artist');
const Product = require('../models/Product');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

const run = async () => {
  if (!MONGO_URI) {
    throw new Error('MONGODB_URI or MONGO_URI must be set');
  }

  const shouldApply = process.argv.includes('--apply');

  await mongoose.connect(MONGO_URI);

  // Find all artists with no products
  const allArtists = await User.find({ role: 'artist' });
  const orphaned = [];

  for (const artist of allArtists) {
    const productCount = await Product.countDocuments({ artistId: artist._id });
    if (productCount === 0) {
      orphaned.push(artist);
    }
  }

  if (orphaned.length === 0) {
    console.log('✅ No orphaned artists found');
    await mongoose.disconnect();
    process.exit(0);
  }

  console.log('Found ' + orphaned.length + ' orphaned artist(s):');
  orphaned.forEach((a) => console.log('  - ' + a.name + ' (' + a.craftCategory + ')'));

  if (!shouldApply) {
    console.log('\nDry run. Use --apply to remove them.');
    await mongoose.disconnect();
    process.exit(0);
  }

  for (const artist of orphaned) {
    await User.deleteOne({ _id: artist._id });
    await Artist.deleteMany({ userId: artist._id });
    console.log('✅ Deleted ' + artist.name);
  }

  console.log('\n✅ Cleanup completed successfully');

  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Cleanup failed:', error.message);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error(disconnectError.message);
  }
  process.exit(1);
});
