#!/usr/bin/env node
/**
 * Debug script: Check what images are stored in the database
 * Usage: node scripts/checkProductImages.js
 */

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const Product = require('../models/Product');
const db = require('../config/db');

const checkProducts = async () => {
  try {
    console.log('Connecting to database...');
    await db();

    console.log('\nFetching all products...\n');
    const products = await Product.find({}).select('_id title images categoryId createdBy artistId approvalStatus isActive');

    if (products.length === 0) {
      console.log('No products found in database');
      process.exit(0);
    }

    console.log(`Found ${products.length} products:\n`);

    products.forEach((product, idx) => {
      console.log(`${idx + 1}. ${product.title}`);
      console.log(`   ID: ${product._id}`);
      console.log(`   Images:`, JSON.stringify(product.images, null, 2));
      console.log(`   Status: ${product.approvalStatus} | Active: ${product.isActive}`);
      console.log(`   Creator: ${product.createdBy || product.artistId}`);
      console.log('   ---');
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
};

checkProducts();
