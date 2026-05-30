const express = require('express');
const { body, param } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const { optionalAuthMiddleware } = require('../middleware/authMiddleware');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');

const router = express.Router();

router.get('/', optionalAuthMiddleware, getCategories);

router.post(
  '/',
  authMiddleware(['admin']),
  [
    body('name').trim().notEmpty().withMessage('Category name is required').isLength({ max: 120 }).withMessage('Category name is too long'),
    body('description').optional({ nullable: true }).isLength({ max: 1000 }).withMessage('Description is too long'),
    body('image').optional({ nullable: true }).isString().withMessage('Image must be a URL string'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  ],
  createCategory
);

router.put(
  '/:id',
  authMiddleware(['admin']),
  [
    param('id').isMongoId().withMessage('Invalid category id'),
    body('name').optional().trim().notEmpty().withMessage('Category name cannot be empty').isLength({ max: 120 }).withMessage('Category name is too long'),
    body('description').optional({ nullable: true }).isLength({ max: 1000 }).withMessage('Description is too long'),
    body('image').optional({ nullable: true }).isString().withMessage('Image must be a URL string'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  ],
  updateCategory
);

router.delete('/:id', authMiddleware(['admin']), [param('id').isMongoId().withMessage('Invalid category id')], deleteCategory);

module.exports = router;
