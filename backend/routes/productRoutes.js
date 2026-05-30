const express = require('express');
const { body, param } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const { uploadProductImages } = require('../middleware/uploadMiddleware');
const {
  getProducts,
  getMyProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  reviewProduct,
  toggleProductLike,
} = require('../controllers/productController');

const router = express.Router();

const productValidation = [
  body('title').optional().trim().isLength({ min: 3, max: 180 }).withMessage('Title must be between 3 and 180 characters'),
  body('description').optional().trim().isLength({ min: 10, max: 5000 }).withMessage('Description must be between 10 and 5000 characters'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a valid non-negative number'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a valid non-negative integer'),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('Rating must be between 0 and 5'),
  body('categoryId').optional().isMongoId().withMessage('Invalid category id'),
  body('artistId').optional().isMongoId().withMessage('Invalid artist id'),
  body('images').optional().custom((value) => Array.isArray(value) || typeof value === 'string').withMessage('Images must be an array or comma separated string'),
  body('existingImages').optional().custom((value) => Array.isArray(value) || typeof value === 'string').withMessage('existingImages must be an array or comma separated string'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
];

router.get('/', getProducts);
router.get('/my', authMiddleware(['artist', 'admin']), getMyProducts);
router.get('/:id', [param('id').isMongoId().withMessage('Invalid product id')], getProductById);

router.post(
  '/:id/like',
  authMiddleware(['user', 'artist', 'admin']),
  [param('id').isMongoId().withMessage('Invalid product id')],
  toggleProductLike
);

router.post(
  '/',
  authMiddleware(['artist', 'admin']),
  uploadProductImages,
  [
    ...productValidation,
    body('title').exists().withMessage('Title is required'),
    body('description').exists().withMessage('Description is required'),
    body('price').exists().withMessage('Price is required'),
    body('categoryId').exists().withMessage('Category is required'),
  ],
  createProduct
);

router.put(
  '/:id',
  authMiddleware(['artist', 'admin']),
  uploadProductImages,
  [param('id').isMongoId().withMessage('Invalid product id'), ...productValidation],
  updateProduct
);
router.delete('/:id', authMiddleware(['artist', 'admin']), [param('id').isMongoId().withMessage('Invalid product id')], deleteProduct);
router.patch(
  '/:id/review',
  authMiddleware(['admin']),
  [
    param('id').isMongoId().withMessage('Invalid product id'),
    body('approvalStatus').isIn(['approved', 'rejected', 'pending']).withMessage('Invalid approval status'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  ],
  reviewProduct
);

module.exports = router;
