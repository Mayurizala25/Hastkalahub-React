/**
 * Migration utility: assign `artistId` on products from `createdBy` when missing.
 *
 * Usage:
 *   node assignArtistIdToProducts.js --dry-run
 *   node assignArtistIdToProducts.js --apply
 *
 * --dry-run : reports how many products would be updated
 * --apply   : performs the updates (use with caution, backup DB first)
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const User = require('../models/User');

const run = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const shouldApply = process.argv.includes('--apply');
  const dryRun = !shouldApply;

  console.log('Scanning products for missing artistId...');
  const products = await Product.find({ $or: [{ artistId: { $exists: false } }, { artistId: null }] })
    .populate('createdBy', 'role _id name');

  const candidates = products.filter(p => p.createdBy && String(p.createdBy.role).toLowerCase() === 'artist');

  console.log(`Found ${products.length} products with missing artistId, ${candidates.length} created by users with role 'artist'.`);

  if (dryRun) {
    console.log('Dry run mode. To apply changes run with --apply');
    candidates.slice(0, 50).forEach((p, idx) => {
      console.log(`${idx + 1}. _id: ${p._id.toString()} title: ${p.title} createdBy: ${p.createdBy?._id?.toString()} (${p.createdBy?.name})`);
    });
    console.log('...');
    await mongoose.disconnect();
    process.exit(0);
  }

  console.log('Applying updates...');
  let updated = 0;
  for (const p of candidates) {
    try {
      await Product.findByIdAndUpdate(p._id, { artistId: p.createdBy._id });
      updated++;
      console.log(`Updated product ${p._id}`);
    } catch (err) {
      console.error(`Failed to update ${p._id}: ${err.message}`);
    }
  }

  console.log(`Completed. Updated ${updated} products.`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch(err => {
  console.error(err);
  process.exit(1);
});
