const { validationResult } = require('express-validator');
const path = require('path');
const Product = require('../models/Product');
const Category = require('../models/Category');
const User = require('../models/User');

const sendValidationError = (res, req) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;
  res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
  return true;
};

const toStoredImageName = (value) => {
  const input = String(value || '').trim();
  if (!input) return '';

  if (/^(https?:|data:)/i.test(input)) {
    return input;
  }

  const normalizedInput = input.replace(/\\/g, '/');
  const filename = path.basename(normalizedInput);
  if (!filename || filename === '.' || filename === '/') return '';

  return filename;
};

const normalizeImages = (images) => {
  if (typeof images === 'string') {
    return normalizeImages(images.split(','));
  }

  if (!Array.isArray(images)) return [];

  return images
    .map((item) => toStoredImageName(item))
    .filter(Boolean);
};

const extractUploadedImages = (req) => {
  if (!Array.isArray(req.files)) return [];
  return req.files
    .map((file) => toStoredImageName(file.filename))
    .filter(Boolean);
};

const parseBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return undefined;
};

// Helper function to normalize category names for comparison
const normalizeCategoryName = (value) => {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
};

// Helper function to validate artist-category match
const validateArtistCategoryMatch = (artistCraftCategory, selectedCategoryName) => {
  const artistCat = normalizeCategoryName(artistCraftCategory);
  const selectedCat = normalizeCategoryName(selectedCategoryName);
  
  // If artist has no category set, they cannot create products yet
  if (!artistCat) {
    return {
      valid: false,
      error: 'Please set your craft category in your profile before adding products',
    };
  }
  
  // If artist category is 'other', reject it as invalid
  if (artistCat === 'other') {
    return {
      valid: false,
      error: 'You must select a specific craft category in your profile to add products',
    };
  }
  
  // Categories must match exactly
  if (artistCat !== selectedCat) {
    return {
      valid: false,
      error: `You can only add products in the "${artistCraftCategory}" category. You selected "${selectedCategoryName}"`,
    };
  }
  
  return { valid: true };
};

const populateProductQuery = (query) => query
  .populate('categoryId', 'name isActive')
  .populate('createdBy', 'name email phone city state role status craftCategory bio profileImage socialLinks contactInfo')
  .populate('artistId', 'name email phone city state role status craftCategory bio profileImage socialLinks contactInfo');

const inferCreatorRole = (product) => {
  const role = String(product?.creatorRole || product?.createdBy?.role || product?.artistId?.role || '').toLowerCase();
  return role === 'admin' ? 'admin' : 'artist';
};

const normalizeOwnerFields = (product) => {
  if (!product) return product;

  if (Array.isArray(product.images)) {
    product.images = normalizeImages(product.images);
  }

  if (!product.createdBy && product.artistId) {
    product.createdBy = product.artistId;
  }
  if (!product.creatorRole) {
    product.creatorRole = inferCreatorRole(product);
  }
  return product;
};

const getProductOwnerId = (product) => String(product?.createdBy?._id || product?.createdBy || product?.artistId?._id || product?.artistId || '');

const getMatchingCategoryIdsForArtist = async (artistCategory) => {
  if (!artistCategory || artistCategory === 'other') {
    return [];
  }

  const categoryDocs = await Category.find({});
  return categoryDocs
    .filter((cat) => normalizeCategoryName(cat.name) === artistCategory)
    .map((cat) => cat._id);
};

const getProducts = async (req, res) => {
  try {
    const query = {};
    const andConditions = [];
    const role = req.user?.role;
    const includeAllScope = String(req.query.scope || '').toLowerCase() === 'all';

    if ((!role || role === 'user') && !includeAllScope) {
      query.approvalStatus = 'approved';
      query.isActive = true;
    }

    if (req.query.categoryId) query.categoryId = req.query.categoryId;
    if (req.query.artistId) {
      // STRICT: only return products whose `artistId` equals the requested
      // artist. This ensures artist profile pages show only that artist's
      // assigned products and prevents other artists' products from mixing in.
      andConditions.push({ artistId: req.query.artistId });
    }
    
    // If an artistId filter is provided, also ensure products belong to that
    // artist's craft category (prevents mixed-category products showing up
    // when browsing an artist). Admins are allowed to bypass this.
    if (req.query.artistId && req.user?.role !== 'admin') {
      try {
        const artist = await User.findById(req.query.artistId);
        const artistCategory = artist?.craftCategory ? normalizeCategoryName(artist.craftCategory) : null;
        if (artistCategory && artistCategory !== 'other') {
          const matchingCategoryIds = await getMatchingCategoryIdsForArtist(artistCategory);
          if (matchingCategoryIds.length > 0) {
            // add to main query so results are constrained to artist category
            query.categoryId = { $in: matchingCategoryIds };
          } else {
            return res.json({ success: true, data: [] });
          }
        }
      } catch (err) {
        console.warn('Error applying artist category filter:', err.message);
      }
    }
    if (req.query.status && role === 'admin') query.approvalStatus = req.query.status;
    if (req.query.isActive !== undefined && role === 'admin') query.isActive = req.query.isActive === 'true';

    if (req.query.search) {
      andConditions.push({
        $or: [
          { title: { $regex: req.query.search, $options: 'i' } },
          { description: { $regex: req.query.search, $options: 'i' } },
        ],
      });
    }

    if (andConditions.length) {
      query.$and = andConditions;
    }

    const products = await populateProductQuery(Product.find(query).sort({ createdAt: -1 }));

    res.json({ success: true, data: products.map((product) => normalizeOwnerFields(product)) });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getMyProducts = async (req, res) => {
  try {
    const ownerId = req.user.id;
    
    // Get the artist's craft category for filtering
    const artist = await User.findById(ownerId);
    const artistCategory = artist?.craftCategory ? normalizeCategoryName(artist.craftCategory) : null;
    
    // Build query to get artist's products. STRICT: only products with
    // `artistId` equal to the artist's id will be returned. This prevents
    // mixed products from appearing on artist pages. Legacy entries without
    // `artistId` should be migrated separately.
    let query = Product.find({ artistId: ownerId });
    
    // If artist has a specific category, filter products to match that category
    if (artistCategory && artistCategory !== 'other') {
      const matchingCategoryIds = await getMatchingCategoryIdsForArtist(artistCategory);

      if (matchingCategoryIds.length > 0) {
        query = query.where('categoryId').in(matchingCategoryIds);
      } else {
        return res.json({ success: true, data: [] });
      }
    }
    
    const products = await populateProductQuery(query.sort({ createdAt: -1 }));

    res.json({ success: true, data: products.map((product) => normalizeOwnerFields(product)) });
  } catch (error) {
    console.error('Get my products error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await populateProductQuery(Product.findById(req.params.id));

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const role = req.user?.role;
    if ((!role || role === 'user') && (product.approvalStatus !== 'approved' || !product.isActive)) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Protect against showing products that do not belong to the creator's
    // declared craft category. If an artist-created product's category does
    // not match their `craftCategory`, hide it from non-admin users.
    try {
      const creator = product.createdBy || product.artistId;
      const creatorRole = String(product.creatorRole || creator?.role || '').toLowerCase();
      if (creatorRole === 'artist') {
        const artistCategory = creator?.craftCategory ? normalizeCategoryName(creator.craftCategory) : null;
        const productCategoryName = product.categoryId?.name ? normalizeCategoryName(product.categoryId.name) : null;
        if (artistCategory && productCategoryName && artistCategory !== 'other' && artistCategory !== productCategoryName) {
          // Non-admins must not see mismatched products
          if (!req.user || req.user.role !== 'admin') {
            return res.status(404).json({ success: false, message: 'Product not found' });
          }
        }
      }
    } catch (err) {
      console.warn('Error checking product/artist category match:', err.message);
    }

    // Get related products from the same category (excluding current product)
    let relatedProducts = [];
    if (product.categoryId?._id) {
      const relatedDocs = await populateProductQuery(
        Product.find({
          _id: { $ne: product._id },
          categoryId: product.categoryId._id,
          approvalStatus: 'approved',
          isActive: true,
        })
          .limit(4)
          .sort({ createdAt: -1 })
      );
      relatedProducts = relatedDocs.map((p) => normalizeOwnerFields(p));
    }

    res.json({ 
      success: true, 
      data: normalizeOwnerFields(product),
      relatedProducts: relatedProducts || [],
    });
  } catch (error) {
    console.error('Get product by id error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const createProduct = async (req, res) => {
  try {
    if (sendValidationError(res, req)) return;

    if (!req.body.title || !req.body.description || req.body.price === undefined || req.body.price === null || !req.body.categoryId) {
      return res.status(400).json({ success: false, message: 'Title, description, price and category are required' });
    }

    const actor = req.user;
    if (!['artist', 'admin'].includes(actor.role)) {
      return res.status(403).json({ success: false, message: 'Only artists and admins can create products' });
    }

    const createdBy = actor.id;
    const creatorRole = actor.role;
    const owner = await User.findById(createdBy);
    if (!owner) {
      return res.status(400).json({ success: false, message: 'Valid owner is required' });
    }

    const category = await Category.findById(req.body.categoryId);
    if (!category || !category.isActive) {
      return res.status(400).json({ success: false, message: 'Valid active category is required' });
    }

    // Enforce strict category matching for artists
    if (creatorRole === 'artist') {
      const validation = validateArtistCategoryMatch(owner.craftCategory, category.name);
      if (!validation.valid) {
        return res.status(403).json({ success: false, message: validation.error });
      }
    }

    const title = req.body.title.trim();
    const incomingImages = normalizeImages(req.body.images);
    const uploadedImages = extractUploadedImages(req);
    const finalImages = [...new Set([...incomingImages, ...uploadedImages])];

    if (!finalImages.length) {
      return res.status(400).json({ success: false, message: 'At least one product image is required' });
    }

    const duplicate = await Product.findOne({
      title: new RegExp(`^${title}$`, 'i'),
      $or: [
        { createdBy },
        { createdBy: { $exists: false }, artistId: createdBy },
      ],
    });

    if (duplicate) {
      return res.status(409).json({ success: false, message: 'Product title already exists for this creator' });
    }

    const product = await Product.create({
      title,
      description: req.body.description.trim(),
      price: Number(req.body.price),
      categoryId: req.body.categoryId,
      createdBy,
      creatorRole,
      artistId: createdBy,
      images: finalImages,
      stock: Number(req.body.stock || 0),
      rating: Number(req.body.rating || 0),
      isActive: parseBoolean(req.body.isActive) ?? true,
      approvalStatus: creatorRole === 'admin' ? 'approved' : 'pending',
    });

    const populated = await populateProductQuery(Product.findById(product._id));

    res.status(201).json({
      success: true,
      data: normalizeOwnerFields(populated),
      message: creatorRole === 'admin' ? 'Product created successfully' : 'Product submitted for admin approval',
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const updateProduct = async (req, res) => {
  try {
    if (sendValidationError(res, req)) return;

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const isOwner = getProductOwnerId(product) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const update = {};

    if (req.body.categoryId) {
      const category = await Category.findById(req.body.categoryId);
      if (!category || !category.isActive) {
        return res.status(400).json({ success: false, message: 'Valid active category is required' });
      }

      // Determine the product's original creator (artist) and validate
      // that the new category matches the artist's craft category. This
      // prevents accidental or manual mismatched assignment by anyone
      // (owner or admin).
      const productCreatorId = product.createdBy || product.artistId;
      if (productCreatorId) {
        const productCreator = await User.findById(productCreatorId);
        if (productCreator && String(productCreator.role).toLowerCase() === 'artist') {
          const validation = validateArtistCategoryMatch(productCreator?.craftCategory, category.name);
          if (!validation.valid) {
            return res.status(403).json({ success: false, message: validation.error });
          }
        }
      }

      update.categoryId = req.body.categoryId;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'title')) {
      update.title = req.body.title.trim();
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'description')) {
      update.description = req.body.description.trim();
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'price')) {
      update.price = Number(req.body.price);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'stock')) {
      update.stock = Number(req.body.stock);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'rating')) {
      update.rating = Number(req.body.rating);
    }

    const uploadedImages = extractUploadedImages(req);
    const hasExistingImages = Object.prototype.hasOwnProperty.call(req.body, 'existingImages');
    const hasLegacyImages = Object.prototype.hasOwnProperty.call(req.body, 'images');
    if (hasExistingImages || hasLegacyImages || uploadedImages.length) {
      const existingImages = hasExistingImages
        ? normalizeImages(req.body.existingImages)
        : hasLegacyImages
          ? normalizeImages(req.body.images)
          : normalizeImages(product.images);

      update.images = [...new Set([...uploadedImages, ...existingImages])];
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'isActive')) {
      const isActive = parseBoolean(req.body.isActive);
      if (typeof isActive === 'boolean') {
        update.isActive = isActive;
      }
    }

    if (!isAdmin) {
      update.approvalStatus = 'pending';
    }

    const updatedProduct = await Product.findByIdAndUpdate(product._id, update, { new: true })
      .populate('categoryId', 'name')
      .populate('createdBy', 'name email role craftCategory bio phone socialLinks contactInfo')
      .populate('artistId', 'name email role craftCategory bio phone socialLinks contactInfo');

    res.json({ success: true, data: normalizeOwnerFields(updatedProduct), message: 'Product updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const isOwner = getProductOwnerId(product) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    await Product.findByIdAndDelete(product._id);
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const reviewProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const nextStatus = req.body.approvalStatus;
    if (!['approved', 'rejected', 'pending'].includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid approval status' });
    }

    const update = { approvalStatus: nextStatus };
    if (Object.prototype.hasOwnProperty.call(req.body, 'isActive')) {
      update.isActive = Boolean(req.body.isActive);
    }

    const updatedProduct = await Product.findByIdAndUpdate(product._id, update, { new: true })
      .populate('categoryId', 'name')
      .populate('createdBy', 'name email role craftCategory bio phone socialLinks contactInfo')
      .populate('artistId', 'name email role craftCategory bio phone socialLinks contactInfo');

    res.json({ success: true, data: normalizeOwnerFields(updatedProduct), message: `Product ${nextStatus}` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

const toggleProductLike = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.approvalStatus !== 'approved' || !product.isActive) {
      return res.status(400).json({ success: false, message: 'Only approved products can be liked' });
    }

    const userId = String(req.user.id);
    const likes = Array.isArray(product.likes) ? product.likes : [];
    const alreadyLiked = likes.some((id) => String(id) === userId);

    const update = alreadyLiked
      ? {
          $pull: { likes: req.user.id },
          $inc: { totalLikes: -1 },
        }
      : {
          $addToSet: { likes: req.user.id },
          $inc: { totalLikes: 1 },
        };

    const updatedProduct = await Product.findByIdAndUpdate(product._id, update, { new: true })
      .populate('categoryId', 'name')
      .populate('createdBy', 'name email role craftCategory bio phone socialLinks contactInfo')
      .populate('artistId', 'name email role craftCategory bio phone socialLinks contactInfo');

    return res.json({
      success: true,
      data: {
        productId: updatedProduct._id,
        liked: !alreadyLiked,
        totalLikes: updatedProduct.totalLikes,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

module.exports = {
  getProducts,
  getMyProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  reviewProduct,
  toggleProductLike,
};
