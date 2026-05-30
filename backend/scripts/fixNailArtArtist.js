/* eslint-env node */
/* global require, process */
/**
 * Fix Nail Art artist issue.
 * 
 * Problem: Nail Art products are linked to wrong artist (neha sharma with Painting & Canvas Art)
 * Solution: Create proper Nail Art artist (Pooja Shah) and relink products
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Category = require('../models/Category');
const Product = require('../models/Product');
const User = require('../models/User');
const Artist = require('../models/Artist');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

const normalizeCategoryName = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');

const buildArtistPayload = async (artist, categoryName, passwordHash) => ({
  name: artist.name,
  email: artist.email,
  password: passwordHash,
  phone: artist.phone,
  gender: artist.gender,
  address: '',
  city: artist.city,
  state: artist.state,
  zip: '',
  role: 'artist',
  status: 'active',
  isVerified: true,
  craftCategory: categoryName,
  bio: artist.bio,
  profileImage: '',
  experienceYears: 3,
  portfolioImages: [],
  socialLinks: { instagram: '', website: '' },
  contactInfo: { phone: artist.phone, email: artist.email, whatsapp: artist.phone },
});

const run = async () => {
  if (!MONGO_URI) {
    throw new Error('MONGODB_URI or MONGO_URI must be set');
  }

  const shouldApply = process.argv.includes('--apply');
  const dryRun = !shouldApply;

  await mongoose.connect(MONGO_URI);

  // Find Nail Art category
  const allCats = await Category.find({ isActive: true });
  const nailCat = allCats.find((c) => normalizeCategoryName(c.name) === normalizeCategoryName('Nail Art'));

  if (!nailCat) {
    throw new Error('Nail Art category not found');
  }

  // Check if Pooja Shah already exists
  const poojaExists = await User.findOne({ email: 'pooja.nailart@example.com', role: 'artist' });

  if (poojaExists) {
    console.log('❌ Pooja Shah already exists');
    await mongoose.disconnect();
    process.exit(1);
  }

  // Find Nail Art products and their current artist
  const nailProducts = await Product.find({ categoryId: nailCat._id });
  console.log('Nail Art products found: ' + nailProducts.length);

  if (dryRun) {
    console.log('\nDry run - will create Pooja Shah and relink ' + nailProducts.length + ' products');
    await mongoose.disconnect();
    process.exit(0);
  }

  // Create Pooja Shah
  const passwordHash = await bcrypt.hash('password123', 10);

  const poojaPayload = await buildArtistPayload(
    {
      name: 'Pooja Shah',
      email: 'pooja.nailart@example.com',
      phone: '9876500003',
      city: 'Rajkot',
      state: 'Gujarat',
      gender: 'female',
      bio: 'Nail Art artist creating stylish nail care and decor products.',
    },
    nailCat.name,
    passwordHash
  );

  const pooja = await User.create(poojaPayload);
  await Artist.create({
    userId: pooja._id,
    name: pooja.name,
    email: pooja.email,
    phone: pooja.phone,
    city: pooja.city,
    craftCategory: pooja.craftCategory,
    experienceYears: pooja.experienceYears,
    portfolioImages: pooja.portfolioImages,
    status: 'active',
    rating: 0,
  });

  console.log('✅ Created Pooja Shah (Nail Art)');

  // Relink all Nail Art products to Pooja
  await Product.updateMany({ categoryId: nailCat._id }, { artistId: pooja._id, createdBy: pooja._id });

  console.log('✅ Relinked ' + nailProducts.length + ' Nail Art products to Pooja Shah');
  console.log('✅ Fix completed successfully');

  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Fix failed:', error.message);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error(disconnectError.message);
  }
  process.exit(1);
});
