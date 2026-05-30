const express = require('express');
const { body, param } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const { uploadProductImages } = require('../middleware/uploadMiddleware');
const {
  getAllArtists,
  getCurrentArtist,
  updateCurrentArtistProfile,
} = require('../controllers/artistController');
const {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');

const router = express.Router();

const artistProductValidation = [
  body('title').optional().trim().isLength({ min: 3, max: 180 }).withMessage('Title must be between 3 and 180 characters'),
  body('description').optional().trim().isLength({ min: 10, max: 5000 }).withMessage('Description must be between 10 and 5000 characters'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a valid non-negative number'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a valid non-negative integer'),
  body('categoryId').optional().isMongoId().withMessage('Invalid category id'),
  body('images').optional().custom((value) => Array.isArray(value) || typeof value === 'string').withMessage('Images must be an array or comma separated string'),
  body('existingImages').optional().custom((value) => Array.isArray(value) || typeof value === 'string').withMessage('existingImages must be an array or comma separated string'),
];

router.get('/me', authMiddleware(['artist']), getCurrentArtist);
router.put('/update-profile', authMiddleware(['artist']), updateCurrentArtistProfile);

router.get('/all', getAllArtists);
router.get('/products', authMiddleware(['artist']), getMyProducts);
router.post(
  '/products',
  authMiddleware(['artist']),
  uploadProductImages,
  [
    ...artistProductValidation,
    body('title').exists().withMessage('Title is required'),
    body('description').exists().withMessage('Description is required'),
    body('price').exists().withMessage('Price is required'),
    body('categoryId').exists().withMessage('Category is required'),
  ],
  createProduct
);
router.put(
  '/products/:id',
  authMiddleware(['artist']),
  uploadProductImages,
  [param('id').isMongoId().withMessage('Invalid product id'), ...artistProductValidation],
  updateProduct
);
router.delete('/products/:id', authMiddleware(['artist']), deleteProduct);

module.exports = router;
