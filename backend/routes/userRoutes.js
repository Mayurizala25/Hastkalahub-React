const express = require('express');
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus
} = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require admin authentication
router.use(authMiddleware(['admin']));

// @route   GET /api/users
// @desc    Get all users
router.get('/', getUsers);

// @route   GET /api/users/:id
// @desc    Get single user
router.get('/:id', getUser);

// @route   POST /api/users
// @desc    Create new user
router.post('/', createUser);

// @route   PUT /api/users/:id
// @desc    Update user
router.put('/:id', updateUser);

// @route   DELETE /api/users/:id
// @desc    Delete user
router.delete('/:id', deleteUser);

// @route   PATCH /api/users/:id/status
// @desc    Toggle user status
router.patch('/:id/status', toggleUserStatus);

module.exports = router;