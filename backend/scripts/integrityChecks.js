/* eslint-env node */
/* global require, process */

require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const User = require('../models/User');
const Category = require('../models/Category');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
// images are located at repo root `public/images`
const IMAGES_DIR = path.join(__dirname, '..', '..', 'public', 'images');

const normalize = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');

(async () => {
  if (!MONGO_URI) {
    console.error('MONGO not set');
    process.exit(1);
  }
  await mongoose.connect(MONGO_URI);

  const products = await Product.find({}).populate('categoryId', 'name').lean();
  const artistsCache = {};
  const categories = await Category.find({}).lean();
  const catMap = {};
  categories.forEach(c => { catMap[c._id.toString()] = c; });

  let missingArtist = 0;
  let missingCategory = 0;
  let mismatchedCategory = 0;
  let missingImages = 0;

  const missingImageFiles = [];
  const mismatchedProducts = [];

  for (const p of products) {
    // check category
    if (!p.categoryId) {
      missingCategory++;
    }
    // check artist
    if (!p.artistId) {
      missingArtist++;
    } else {
      const aid = p.artistId.toString();
      if (!artistsCache[aid]) {
        const u = await User.findById(aid).lean();
        artistsCache[aid] = u || null;
      }
      const artist = artistsCache[aid];
      if (!artist) {
        missingArtist++;
      } else if (p.categoryId && normalize(artist.craftCategory) !== normalize(p.categoryId.name)) {
        mismatchedCategory++;
        mismatchedProducts.push({ productId: p._id.toString(), title: p.title, artist: artist.name, artistCategory: artist.craftCategory, productCategory: p.categoryId.name });
      }
    }

    // check images exist
    if (Array.isArray(p.images) && p.images.length) {
      for (const img of p.images) {
        const filepath = path.join(IMAGES_DIR, img);
        if (!fs.existsSync(filepath)) {
          missingImages++;
          missingImageFiles.push({ productId: p._id.toString(), title: p.title, image: img });
        }
      }
    }
  }

  console.log('Integrity check results:');
  console.log('- Total products:', products.length);
  console.log('- Missing category refs:', missingCategory);
  console.log('- Missing artist refs:', missingArtist);
  console.log('- Mismatched artist/category:', mismatchedCategory);
  console.log('- Missing image files:', missingImages);

  if (mismatchedProducts.length) {
    console.log('\nMismatched products:');
    mismatchedProducts.forEach(m => console.log(' -', m.title, '| artist:', m.artist, '->', m.artistCategory, '| productCategory:', m.productCategory));
  }
  if (missingImageFiles.length) {
    console.log('\nMissing image files:');
    missingImageFiles.forEach(m => console.log(' -', m.title, 'missing image:', m.image));
  }

  await mongoose.disconnect();
  process.exit(0);
})();
