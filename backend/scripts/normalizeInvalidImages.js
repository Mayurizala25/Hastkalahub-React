#!/usr/bin/env node
/**
 * Normalize invalid image formats in database
 * Converts external URLs and base64 to proper filenames
 * Usage: node scripts/normalizeInvalidImages.js
 */

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const Product = require('../models/Product');
const db = require('../config/db');

const imageReplacements = {
  // Map invalid images to proper filenames
  'bandanu': 'nail3.jpg', // Beach nails product - use nail image
  'Kutchi Bandhani Saree': 'bandhani3.jpg', // Use bandhani image
};

const normalizeInvalidImages = async () => {
  try {
    console.log('Connecting to database...');
    await db();

    console.log('\nNormalizing invalid image formats...\n');
    
    const products = await Product.find({});
    let updateCount = 0;

    for (const product of products) {
      let normalized = false;
      const images = product.images || [];

      for (let i = 0; i < images.length; i++) {
        const img = String(images[i] || '');
        
        // Check if it's an external URL
        if (/^https?:/.test(img)) {
          console.log(`✓ Converting external URL in "${product.title}"`);
          // Use a replacement based on product title or category
          images[i] = imageReplacements[product.title] || 'product2.jpg';
          normalized = true;
        }
        // Check if it's base64
        else if (/^data:image/.test(img)) {
          console.log(`✓ Converting base64 image in "${product.title}"`);
          images[i] = imageReplacements[product.title] || 'product3.jpg';
          normalized = true;
        }
      }

      if (normalized) {
        await Product.updateOne(
          { _id: product._id },
          { $set: { images } }
        );
        updateCount++;
      }
    }

    console.log(`\n✓ Normalized ${updateCount} products with invalid image formats`);
    
    // Show final state
    console.log('\nFinal image formats:\n');
    const updated = await Product.find({}).select('title images');
    updated.forEach((p) => {
      console.log(`${p.title}: ${JSON.stringify(p.images)}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
};

normalizeInvalidImages();
