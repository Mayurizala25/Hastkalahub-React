/* eslint-env node */
/* global require, process */
/**
 * Complete missing categories by adding artists and products.
 *
 * What it does:
 * - Identifies categories without artists
 * - Identifies categories without products
 * - Creates missing artists for empty categories
 * - Seeds minimum 1-3 products per category using existing images
 * - Maintains strict one-artist-one-category mapping
 *
 * Usage:
 *   node scripts/completeMissingCategories.js --dry-run
 *   node scripts/completeMissingCategories.js --apply
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Category = require('../models/Category');
const Product = require('../models/Product');
const User = require('../models/User');
const Artist = require('../models/Artist');

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

// Missing category completions with artist info and product definitions
const MISSING_CATEGORIES = {
  Textile: {
    artist: {
      name: 'Priya Sharma',
      email: 'priya.textile@example.com',
      phone: '9876500006',
      city: 'Indore',
      state: 'Madhya Pradesh',
      gender: 'female',
      bio: 'Textile artist creating handwoven fabrics and traditional patterns.',
    },
    products: [
      {
        title: 'Handwoven Cotton Fabric',
        description: 'Beautiful handwoven cotton textile with traditional patterns.',
        price: 1299,
        stock: 10,
        images: ['Textile.jpg'],
      },
    ],
  },
  Jewelry: {
    artist: {
      name: 'Vikram Desai',
      email: 'vikram.jewelry@example.com',
      phone: '9876500007',
      city: 'Jaipur',
      state: 'Rajasthan',
      gender: 'male',
      bio: 'Jewelry artist crafting elegant handmade jewelry pieces.',
    },
    products: [
      {
        title: 'Sterling Silver Pendant',
        description: 'Handcrafted sterling silver jewelry pendant.',
        price: 1899,
        stock: 8,
        images: ['jewellary.jpg'],
      },
      {
        title: 'Traditional Necklace Set',
        description: 'Traditional handmade necklace and earring set.',
        price: 2499,
        stock: 6,
        images: ['jewellary1.jpg', 'jewellary2.jpg'],
      },
    ],
  },
  Accessories: {
    artist: {
      name: 'Neha Patel',
      email: 'neha.accessories@example.com',
      phone: '9876500008',
      city: 'Bangalore',
      state: 'Karnataka',
      gender: 'female',
      bio: 'Accessories designer creating unique handcrafted items.',
    },
    products: [
      {
        title: 'Leather Hand Bag',
        description: 'Handcrafted leather handbag with traditional design.',
        price: 1599,
        stock: 9,
        images: ['Accessories-bag.jpg', 'Accessories-bag1.jpg'],
      },
      {
        title: 'Printed Cap Collection',
        description: 'Custom printed caps with artistic designs.',
        price: 499,
        stock: 20,
        images: ['Accessories-cap.jpg'],
      },
    ],
  },
  'Gifts & Custom Art': {
    artist: {
      name: 'Arjun Mehta',
      email: 'arjun.customart@example.com',
      phone: '9876500009',
      city: 'Delhi',
      state: 'Delhi',
      gender: 'male',
      bio: 'Custom art and gift artist creating personalized handmade pieces.',
    },
    products: [
      {
        title: 'Personalized Photo Frame',
        description: 'Custom photo frame with artistic embellishments.',
        price: 799,
        stock: 16,
        images: ['gift&custome art.jpg'],
      },
      {
        title: 'Custom Wall Art',
        description: 'Handmade custom wall art piece for home decoration.',
        price: 1699,
        stock: 12,
        images: ['gift&custome art1.jpg', 'gift&custome art2.jpg'],
      },
    ],
  },
  Bandhani: {
    artist: {
      name: 'Shreya Rajpurohit',
      email: 'shreya.bandhani@example.com',
      phone: '9876500010',
      city: 'Udaipur',
      state: 'Rajasthan',
      gender: 'female',
      bio: 'Bandhani artist specializing in traditional tie and dye techniques.',
    },
    products: [
      {
        title: 'Traditional Bandhani Saree',
        description: 'Authentic handmade bandhani saree with traditional patterns.',
        price: 1999,
        stock: 10,
        images: ['bandhani.jpg', 'bandhani1.jpg'],
      },
      {
        title: 'Bandhani Dress Material',
        description: 'Beautiful bandhani patterned fabric for custom tailoring.',
        price: 899,
        stock: 14,
        images: ['bandhani2.jpg', 'bandhani3.jpg'],
      },
    ],
  },
  'Resin Art': {
    artist: {
      name: 'Karan Singh',
      email: 'karan.resinart@example.com',
      phone: '9876500011',
      city: 'Pune',
      state: 'Maharashtra',
      gender: 'male',
      bio: 'Resin artist creating stunning epoxy resin art pieces.',
    },
    products: [
      {
        title: 'Resin Art Coasters Set',
        description: 'Handmade resin coasters with artistic embedded designs.',
        price: 699,
        stock: 18,
        images: ['resin1.jpg'],
      },
      {
        title: 'Resin Art Keychain',
        description: 'Unique resin art keychain with colored resin inclusions.',
        price: 399,
        stock: 25,
        images: ['resin2.jpg', 'resin3.jpg'],
      },
      {
        title: 'Resin Art Wall Hanging',
        description: 'Beautiful resin art piece perfect for wall decoration.',
        price: 1499,
        stock: 11,
        images: ['resin4.jpg', 'resin5.jpg'],
      },
    ],
  },
};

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

  const categories = await Category.find({ isActive: true });
  const categoryMap = {};
  for (const cat of categories) {
    categoryMap[normalizeCategoryName(cat.name)] = cat;
  }

  const missingCategoriesToFill = [];
  for (const [categoryName, data] of Object.entries(MISSING_CATEGORIES)) {
    const normalizedName = normalizeCategoryName(categoryName);
    const category = categories.find((c) => normalizeCategoryName(c.name) === normalizedName);

    if (!category) {
      console.error(`❌ Category not found: ${categoryName}`);
      continue;
    }

    const existingArtist = await User.findOne({
      role: 'artist',
      craftCategory: category.name,
    });

    if (!existingArtist) {
      missingCategoriesToFill.push({ category, ...data });
    }
  }

  const plannedProducts = missingCategoriesToFill.reduce((acc, item) => acc + item.products.length, 0);

  console.log('Completion plan:');
  console.log(`- Missing artists to create: ${missingCategoriesToFill.length}`);
  console.log(`- Products to create: ${plannedProducts}`);

  if (dryRun) {
    console.log('\nDry run only. Re-run with --apply to execute the completion.');
    missingCategoriesToFill.forEach((item, index) => {
      console.log(`\n${index + 1}. ${item.artist.name} → ${item.category.name}`);
      item.products.forEach((prod) => {
        console.log(`   - ${prod.title}`);
      });
    });
    await mongoose.disconnect();
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash('password123', 10);

  for (const item of missingCategoriesToFill) {
    const { category, artist: artistData, products } = item;

    // Create artist user
    const createdArtist = await User.create(
      await buildArtistPayload(artistData, category.name, passwordHash)
    );

    // Create legacy Artist record
    await Artist.create({
      userId: createdArtist._id,
      name: createdArtist.name,
      email: createdArtist.email,
      phone: createdArtist.phone || artistData.phone,
      city: createdArtist.city || '',
      craftCategory: createdArtist.craftCategory || category.name,
      experienceYears: createdArtist.experienceYears || 0,
      portfolioImages: createdArtist.portfolioImages || [],
      status: 'active',
      rating: 0,
    });

    // Create products
    for (const productData of products) {
      await Product.create({
        title: productData.title,
        description: productData.description,
        price: productData.price,
        categoryId: category._id,
        createdBy: createdArtist._id,
        creatorRole: 'artist',
        artistId: createdArtist._id,
        images: productData.images,
        stock: productData.stock,
        rating: 4,
        isActive: true,
        approvalStatus: 'approved',
      });
    }

    console.log(`✅ Created: ${artistData.name} (${category.name}) with ${products.length} product(s)`);
  }

  console.log('\n✅ Completion finished successfully.');
  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Completion failed:', error.message);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error(disconnectError.message);
  }
  process.exit(1);
});
