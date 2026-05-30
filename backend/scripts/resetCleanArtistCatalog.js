/* eslint-env node */
/* global require, process */
/**
 * Clean artist-product reset and seed script.
 *
 * What it does:
 * - Deletes all products
 * - Deletes all existing artist users
 * - Keeps categories intact
 * - Recreates artists and products with strict one-artist / one-category mapping
 * - Uses only existing image files from public/images
 *
 * Usage:
 *   node scripts/resetCleanArtistCatalog.js --dry-run
 *   node scripts/resetCleanArtistCatalog.js --apply
 *
 * Default behavior is dry-run. Use --apply to perform changes.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Category = require('../models/Category');
const Product = require('../models/Product');
const User = require('../models/User');
const Artist = require('../models/Artist');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

const CATEGORY_ALIASES = {
  'Home Decor': ['home decor'],
  Painting: ['painting', 'paintings (warli, madhubani)', 'painting / art'],
  'Nail Art': ['nail art', 'nail arts'],
  Embroidery: ['embroidery'],
  Pottery: ['pottery', 'pottery & clay art', 'pottery & clay'],
};

const ARTISTS = [
  {
    name: 'Mansi Bhada',
    email: 'mansi.home.decor@example.com',
    phone: '9876500001',
    city: 'Ahmedabad',
    state: 'Gujarat',
    gender: 'female',
    categoryKey: 'Home Decor',
    bio: 'Home Decor artist creating handcrafted decor items.',
  },
  {
    name: 'Aarav Patel',
    email: 'aarav.painting@example.com',
    phone: '9876500002',
    city: 'Surat',
    state: 'Gujarat',
    gender: 'male',
    categoryKey: 'Painting',
    bio: 'Painting artist creating traditional and contemporary art pieces.',
  },
  {
    name: 'Pooja Shah',
    email: 'pooja.nailart@example.com',
    phone: '9876500003',
    city: 'Rajkot',
    state: 'Gujarat',
    gender: 'female',
    categoryKey: 'Nail Art',
    bio: 'Nail Art artist creating stylish nail care and decor products.',
  },
  {
    name: 'Riya Desai',
    email: 'riya.embroidery@example.com',
    phone: '9876500004',
    city: 'Bhuj',
    state: 'Gujarat',
    gender: 'female',
    categoryKey: 'Embroidery',
    bio: 'Embroidery artist creating handcrafted stitched products.',
  },
  {
    name: 'Dev Patel',
    email: 'dev.pottery@example.com',
    phone: '9876500005',
    city: 'Vadodara',
    state: 'Gujarat',
    gender: 'male',
    categoryKey: 'Pottery',
    bio: 'Pottery artist creating handmade clay and ceramic products.',
  },
];

const PRODUCTS = {
  'Home Decor': [
    { title: 'Woven Wall Hanging', description: 'Handcrafted wall hanging made from existing home decor assets.', price: 1499, stock: 12, images: ['homedecor2.jpg'] },
    { title: 'Decorative Tray Set', description: 'Decorative tray set created from existing home decor images.', price: 1899, stock: 10, images: ['homedecor3.jpg'] },
    { title: 'Boho Planter Holder', description: 'Boho planter holder using only existing home decor imagery.', price: 1099, stock: 14, images: ['homedecor4.jpg', 'homedecor5.jpg'] },
  ],
  Painting: [
    { title: 'Abstract Canvas Painting', description: 'Handmade painting item using existing painting image assets.', price: 2499, stock: 8, images: ['painting1.jpg'] },
    { title: 'Traditional Art Frame', description: 'Traditional art frame using existing painting assets.', price: 2199, stock: 6, images: ['painting2.jpg'] },
    { title: 'Artist Brush Set', description: 'Artist brush set image-based product for the painting category.', price: 899, stock: 18, images: ['paintingtools.jpg'] },
  ],
  'Nail Art': [
    { title: 'Luxury Manicure Kit', description: 'Luxury manicure kit using existing nail art assets.', price: 1599, stock: 15, images: ['nail5.jpg'] },
    { title: 'Festival Nail Art Set', description: 'Festival nail art set using existing nail images only.', price: 799, stock: 20, images: ['nail4.jpg'] },
    { title: 'Bridal Nail Art Collection', description: 'Bridal nail art collection seeded from existing project images.', price: 1299, stock: 16, images: ['nail2.jpg', 'nail3.jpg'] },
  ],
  Embroidery: [
    { title: 'Hand Embroidered Clutch', description: 'Hand embroidered clutch using existing embroidery assets.', price: 1299, stock: 11, images: ['embroidery3.jpg'] },
    { title: 'Mirror Work Cushion Cover', description: 'Mirror work cushion cover using existing embroidery images.', price: 899, stock: 20, images: ['embroidery2.jpg'] },
    { title: 'Embroidered Kurti', description: 'Embroidered kurti using the existing project image files.', price: 1799, stock: 9, images: ['embroiderykurti.jpg'] },
    { title: 'Kutchi Cushion', description: 'Kutchi cushion using the existing embroidery cushion image.', price: 1099, stock: 13, images: ['Embroiderycusan.jpg'] },
  ],
  Pottery: [
    { title: 'Clay Pottery Vase', description: 'Handcrafted clay vase using existing pottery assets.', price: 799, stock: 12, images: ['pottery1.jpg'] },
    { title: 'Terracotta Tea Set', description: 'Terracotta tea set using existing pottery assets.', price: 2199, stock: 8, images: ['pottery2.jpg'] },
    { title: 'Ceramic Serving Bowl', description: 'Ceramic serving bowl using existing pottery images.', price: 999, stock: 14, images: ['pottery3.jpg'] },
    { title: 'Earthen Diya Set', description: 'Earthen diya set using existing pottery images.', price: 499, stock: 22, images: ['pottery4.jpg'] },
    { title: 'Handmade Utility Pot', description: 'Handmade utility pot using existing pottery image files.', price: 1199, stock: 10, images: ['pottery5.jpg'] },
  ],
};

const normalizeCategoryName = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');

const resolveCategory = (categories, categoryKey) => {
  const aliases = [categoryKey, ...(CATEGORY_ALIASES[categoryKey] || [])].map(normalizeCategoryName);
  return categories.find((category) => aliases.includes(normalizeCategoryName(category.name))) || null;
};

const resolveCategoryMap = async () => {
  const categories = await Category.find({});
  const map = {};

  for (const key of Object.keys(CATEGORY_ALIASES)) {
    const existing = resolveCategory(categories, key);
    if (existing) {
      map[key] = existing;
      continue;
    }

    const created = await Category.create({
      name: key,
      description: `${key} handmade craft products`,
      image: '',
      isActive: true,
    });
    map[key] = created;
  }

  return map;
};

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
  const categoryMap = await resolveCategoryMap();
  const passwordHash = await bcrypt.hash('password123', 10);

  const plannedProducts = Object.entries(PRODUCTS).flatMap(([categoryKey, items]) =>
    items.map((item) => ({ categoryKey, ...item }))
  );

  console.log('Reset plan:');
  console.log(`- Delete all products: yes`);
  console.log(`- Delete all artists: yes`);
  console.log(`- Keep categories: yes`);
  console.log(`- Recreate artists: ${ARTISTS.length}`);
  console.log(`- Recreate products: ${plannedProducts.length}`);

  if (dryRun) {
    console.log('\nDry run only. Re-run with --apply to execute the reset.');
    ARTISTS.forEach((artist, index) => {
      const category = categoryMap[artist.categoryKey];
      console.log(`${index + 1}. ${artist.name} -> ${category?.name || artist.categoryKey}`);
    });
    await mongoose.disconnect();
    process.exit(0);
  }

  await Product.deleteMany({});
  await User.deleteMany({ role: 'artist' });
  await Artist.deleteMany({});

  const createdArtists = [];
  for (const artist of ARTISTS) {
    const category = categoryMap[artist.categoryKey];
    if (!category) {
      throw new Error(`Category not found for ${artist.categoryKey}`);
    }

    const createdArtist = await User.create(await buildArtistPayload(artist, category.name, passwordHash));
    await Artist.create({
      userId: createdArtist._id,
      name: createdArtist.name,
      email: createdArtist.email,
      phone: createdArtist.phone || artist.phone,
      city: createdArtist.city || '',
      craftCategory: createdArtist.craftCategory || category.name,
      experienceYears: createdArtist.experienceYears || 0,
      portfolioImages: createdArtist.portfolioImages || [],
      status: 'active',
      rating: 0,
    });
    createdArtists.push({ artist: createdArtist, category });
  }

  for (let i = 0; i < createdArtists.length; i += 1) {
    const { artist, category } = createdArtists[i];
    const items = PRODUCTS[Object.keys(PRODUCTS)[i]];
    for (const product of items) {
      await Product.create({
        title: product.title,
        description: product.description,
        price: product.price,
        categoryId: category._id,
        createdBy: artist._id,
        creatorRole: 'artist',
        artistId: artist._id,
        images: product.images,
        stock: product.stock,
        rating: 4,
        isActive: true,
        approvalStatus: 'approved',
      });
    }
  }

  console.log('Reset completed successfully.');
  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Reset failed:', error.message);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error(disconnectError.message);
  }
  process.exit(1);
});
