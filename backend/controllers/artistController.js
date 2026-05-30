const User = require('../models/User');
const Product = require('../models/Product');
const Category = require('../models/Category');

const sanitizeString = (value = '') => value.toString().trim();

const safeUserProjection = '-password -otp -otpExpiry -otpCode -otpExpiresAt -otpAttempts -otpPurpose';

const normalizeList = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeString(item)).filter(Boolean);
  }

  if (typeof value === 'string' && value.trim()) {
    return value.split(',').map((item) => sanitizeString(item)).filter(Boolean);
  }

  return [];
};

const normalizeNested = (value, fallback = {}) => {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }

  return fallback;
};

// Helper function to normalize category names for comparison
const normalizeCategoryName = (value) => {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
};

const getMatchingCategoryIdsForArtist = async (artistCategory) => {
  if (!artistCategory || artistCategory === 'other') {
    return [];
  }

  const categoryDocs = await Category.find({});
  return categoryDocs
    .filter((cat) => normalizeCategoryName(cat.name) === artistCategory)
    .map((cat) => cat._id);
};

const getAllArtists = async (req, res) => {
  try {
    const query = { role: 'artist' };

    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { city: { $regex: req.query.search, $options: 'i' } },
        { craftCategory: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    if (req.query.status && ['active', 'blocked'].includes(String(req.query.status).toLowerCase())) {
      query.status = String(req.query.status).toLowerCase();
    }

    if (req.query.city) {
      query.city = { $regex: req.query.city, $options: 'i' };
    }

    if (req.query.craftCategory) {
      query.craftCategory = { $regex: req.query.craftCategory, $options: 'i' };
    }

    const artists = await User.find(query).select(safeUserProjection).sort({ createdAt: -1 });

    return res.json({ success: true, data: artists });
  } catch (error) {
    console.error('Get artists error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getCurrentArtist = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(safeUserProjection);

    if (!user) {
      return res.status(404).json({ success: false, message: 'Artist not found' });
    }

    const artistCategory = user.craftCategory ? normalizeCategoryName(user.craftCategory) : null;
    // STRICT: only return products where `artistId` equals this artist's id.
    // This ensures the artist profile shows only products actually assigned
    // to the artist and prevents mixed-category or other artists' products
    // from appearing. Legacy/missing `artistId` records must be migrated.
    let productQuery = { artistId: user._id };

    // If artist has a specific category, filter products to match that category
    if (artistCategory && artistCategory !== 'other') {
      const matchingCategoryIds = await getMatchingCategoryIdsForArtist(artistCategory);

      if (matchingCategoryIds.length > 0) {
        productQuery.categoryId = { $in: matchingCategoryIds };
      } else {
        return res.json({
          success: true,
          data: {
            artist: user,
            stats: { totalProducts: 0 },
            recentProducts: [],
          },
        });
      }
    }

    const [totalProducts, recentProducts] = await Promise.all([
      Product.countDocuments(productQuery),
      Product.find(productQuery)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('categoryId', 'name')
        .select('title description price images categoryId approvalStatus isActive createdAt'),
    ]);

    return res.json({
      success: true,
      data: {
        artist: user,
        stats: { totalProducts },
        recentProducts,
      },
    });
  } catch (error) {
    console.error('Get current artist error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

const updateCurrentArtistProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'Artist not found' });
    }

    if (user.role !== 'artist') {
      return res.status(403).json({ success: false, message: 'Artist access required' });
    }

    const updates = {};

    if (Object.prototype.hasOwnProperty.call(req.body, 'bio')) {
      updates.bio = sanitizeString(req.body.bio);
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'craftCategory')) {
      updates.craftCategory = sanitizeString(req.body.craftCategory);
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'profileImage')) {
      updates.profileImage = sanitizeString(req.body.profileImage);
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'portfolioImages')) {
      updates.portfolioImages = normalizeList(req.body.portfolioImages);
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'socialLinks') || Object.prototype.hasOwnProperty.call(req.body, 'instagram') || Object.prototype.hasOwnProperty.call(req.body, 'website')) {
      const incomingSocialLinks = normalizeNested(req.body.socialLinks, {});
      updates.socialLinks = {
        instagram: sanitizeString(incomingSocialLinks.instagram || req.body.instagram || user.socialLinks?.instagram || ''),
        website: sanitizeString(incomingSocialLinks.website || req.body.website || user.socialLinks?.website || ''),
      };
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'contactInfo') || Object.prototype.hasOwnProperty.call(req.body, 'contactPhone') || Object.prototype.hasOwnProperty.call(req.body, 'contactEmail') || Object.prototype.hasOwnProperty.call(req.body, 'contactWhatsapp')) {
      const incomingContact = normalizeNested(req.body.contactInfo, {});
      updates.contactInfo = {
        phone: sanitizeString(incomingContact.phone || req.body.contactPhone || user.contactInfo?.phone || user.phone || ''),
        email: sanitizeString(incomingContact.email || req.body.contactEmail || user.contactInfo?.email || user.email || '').toLowerCase(),
        whatsapp: sanitizeString(incomingContact.whatsapp || req.body.contactWhatsapp || user.contactInfo?.whatsapp || user.phone || ''),
      };
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'phone')) {
      updates.phone = sanitizeString(req.body.phone);
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'address')) {
      updates.address = sanitizeString(req.body.address);
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'city')) {
      updates.city = sanitizeString(req.body.city);
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'state')) {
      updates.state = sanitizeString(req.body.state);
    }

    const updatedUser = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true }).select(safeUserProjection);

    return res.json({ success: true, data: updatedUser, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update artist profile error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getAllArtists,
  getCurrentArtist,
  updateCurrentArtistProfile,
};
