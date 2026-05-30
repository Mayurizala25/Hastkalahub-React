/**
 * Product-Artist Category Mapping Validation Script
 * 
 * This script validates that all products match their creator's craft category.
 * It identifies mismatches and can optionally report or fix them.
 * 
 * Usage:
 *   node validateProductArtistMapping.js [--fix] [--report]
 * 
 * Options:
 *   --fix      : Fix mismatched products by setting them to pending for review
 *   --report   : Generate a detailed report (default behavior)
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const User = require('../models/User');
const Category = require('../models/Category');

const normalizeCategoryName = (value) => {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
};

async function validateMapping() {
  try {
    console.log('🔍 Starting Product-Artist Category Mapping Validation...\n');

    // Connect to database
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI not set in environment variables');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const shouldFix = process.argv.includes('--fix');
    const shouldReport = process.argv.includes('--report') || !shouldFix;

    // Get all products with their creators and categories
    const products = await Product.find({})
      .populate('createdBy', 'name email craftCategory role')
      .populate('artistId', 'name email craftCategory role')
      .populate('categoryId', 'name');

    console.log(`📦 Found ${products.length} products to validate\n`);

    let mismatches = [];
    let missingCategories = [];
    let invalidArtists = [];
    let validProducts = [];

    // Validate each product
    for (const product of products) {
      const creator = product.createdBy || product.artistId;
      const creatorRole = product.creatorRole || creator?.role;
      const productCategory = product.categoryId?.name;
      
      // Skip admin products
      if (creatorRole === 'admin') {
        validProducts.push(product._id);
        continue;
      }

      // Validate artist product
      if (creatorRole === 'artist') {
        // Check if creator exists
        if (!creator) {
          invalidArtists.push({
            productId: product._id,
            title: product.title,
            creatorId: product.createdBy || product.artistId,
            issue: 'Creator not found',
          });
          continue;
        }

        // Check if artist has craft category
        if (!creator.craftCategory) {
          invalidArtists.push({
            productId: product._id,
            title: product.title,
            creatorId: creator._id,
            creatorName: creator.name,
            issue: 'Artist has no craft category set',
          });
          continue;
        }

        // Check if product has category
        if (!productCategory) {
          missingCategories.push({
            productId: product._id,
            title: product.title,
            creatorId: creator._id,
            creatorName: creator.name,
            creatorCategory: creator.craftCategory,
            issue: 'Product has no category assigned',
          });
          continue;
        }

        // Validate category match
        const artistCat = normalizeCategoryName(creator.craftCategory);
        const productCat = normalizeCategoryName(productCategory);

        if (artistCat === 'other') {
          invalidArtists.push({
            productId: product._id,
            title: product.title,
            creatorId: creator._id,
            creatorName: creator.name,
            issue: 'Artist category is "other" (invalid)',
          });
          continue;
        }

        if (artistCat !== productCat) {
          mismatches.push({
            productId: product._id,
            title: product.title,
            creatorId: creator._id,
            creatorName: creator.name,
            creatorCategory: creator.craftCategory,
            productCategory: productCategory,
            expectedCategory: creator.craftCategory,
            approvalStatus: product.approvalStatus,
          });
        } else {
          validProducts.push(product._id);
        }
      }
    }

    // Report results
    console.log('📊 VALIDATION RESULTS:\n');
    console.log(`✅ Valid products: ${validProducts.length}`);
    console.log(`⚠️  Mismatched categories: ${mismatches.length}`);
    console.log(`❌ Missing categories: ${missingCategories.length}`);
    console.log(`❌ Invalid artists: ${invalidArtists.length}`);
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    // Show mismatches
    if (mismatches.length > 0) {
      console.log('🔴 MISMATCHED PRODUCTS (Category mismatch):\n');
      mismatches.forEach((mismatch, idx) => {
        console.log(`${idx + 1}. Product: ${mismatch.title}`);
        console.log(`   ID: ${mismatch.productId}`);
        console.log(`   Artist: ${mismatch.creatorName}`);
        console.log(`   Artist Category: ${mismatch.creatorCategory}`);
        console.log(`   Product Category: ${mismatch.productCategory}`);
        console.log(`   Status: ${mismatch.approvalStatus}`);
        console.log('');
      });
    }

    // Show missing categories
    if (missingCategories.length > 0) {
      console.log('\n🟡 PRODUCTS WITH MISSING CATEGORIES:\n');
      missingCategories.forEach((item, idx) => {
        console.log(`${idx + 1}. Product: ${item.title}`);
        console.log(`   Artist: ${item.creatorName}`);
        console.log(`   Artist Category: ${item.creatorCategory}`);
        console.log('');
      });
    }

    // Show invalid artists
    if (invalidArtists.length > 0) {
      console.log('\n🟠 PRODUCTS WITH INVALID ARTISTS:\n');
      invalidArtists.forEach((item, idx) => {
        console.log(`${idx + 1}. Product: ${item.title}`);
        console.log(`   Issue: ${item.issue}`);
        if (item.creatorName) {
          console.log(`   Artist: ${item.creatorName}`);
        }
        if (item.creatorCategory) {
          console.log(`   Artist Category: ${item.creatorCategory}`);
        }
        console.log('');
      });
    }

    // Fix if requested
    if (shouldFix && mismatches.length > 0) {
      console.log('\n🔧 FIXING MISMATCHED PRODUCTS...\n');
      let fixed = 0;
      let errors = 0;

      for (const mismatch of mismatches) {
        try {
          // Set product to pending for admin review
          await Product.findByIdAndUpdate(mismatch.productId, {
            approvalStatus: 'pending',
            isActive: false,
          });
          fixed++;
          console.log(`✅ Fixed: ${mismatch.title} → Set to pending for review`);
        } catch (err) {
          errors++;
          console.log(`❌ Error fixing ${mismatch.title}: ${err.message}`);
        }
      }

      console.log(`\n✅ Fixed: ${fixed} products`);
      console.log(`❌ Errors: ${errors} products\n`);
    }

    // Generate summary report file
    const report = {
      timestamp: new Date().toISOString(),
      totalProducts: products.length,
      validProducts: validProducts.length,
      mismatches: mismatches.length,
      missingCategories: missingCategories.length,
      invalidArtists: invalidArtists.length,
      details: {
        mismatches,
        missingCategories,
        invalidArtists,
      },
      actions: {
        fixed: shouldFix ? mismatches.length : 0,
      },
    };

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('📝 Summary:');
    console.log(`   Total Products: ${report.totalProducts}`);
    console.log(`   Valid: ${report.validProducts}`);
    console.log(`   Issues Found: ${mismatches.length + missingCategories.length + invalidArtists.length}`);
    if (shouldFix) {
      console.log(`   Products Fixed: ${mismatches.length}`);
    }
    console.log('\n✨ Validation complete!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error during validation:', error.message);
    console.error(error);
    process.exit(1);
  }
}

// Run validation
validateMapping();
