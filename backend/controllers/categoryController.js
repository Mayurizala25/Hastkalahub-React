const { validationResult } = require('express-validator');
const Category = require('../models/Category');
const Product = require('../models/Product');

const normalizeName = (name = '') => name.toString().trim();

const sendValidationError = (res, req) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;
  res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
  return true;
};

const getCategories = async (req, res) => {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.includeInactive === 'true';
    const query = includeInactive ? {} : { isActive: true };

    if (req.query.search) {
      query.name = { $regex: req.query.search, $options: 'i' };
    }

    const categories = await Category.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const createCategory = async (req, res) => {
  try {
    if (sendValidationError(res, req)) return;

    const name = normalizeName(req.body.name);
    const exists = await Category.findOne({ name: new RegExp(`^${name}$`, 'i') });
    if (exists) {
      return res.status(409).json({ success: false, message: 'Category already exists' });
    }

    const category = await Category.create({
      name,
      description: (req.body.description || '').trim(),
      image: (req.body.image || '').trim(),
      isActive: req.body.isActive !== false,
    });

    res.status(201).json({ success: true, data: category, message: 'Category created successfully' });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const updateCategory = async (req, res) => {
  try {
    if (sendValidationError(res, req)) return;

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const nextName = req.body.name ? normalizeName(req.body.name) : category.name;
    if (nextName.toLowerCase() !== category.name.toLowerCase()) {
      const duplicate = await Category.findOne({
        _id: { $ne: category._id },
        name: new RegExp(`^${nextName}$`, 'i'),
      });
      if (duplicate) {
        return res.status(409).json({ success: false, message: 'Category already exists' });
      }
      category.name = nextName;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'description')) {
      category.description = (req.body.description || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'image')) {
      category.image = (req.body.image || '').trim();
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'isActive')) {
      category.isActive = Boolean(req.body.isActive);
    }

    await category.save();

    res.json({ success: true, data: category, message: 'Category updated successfully' });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const linkedProductCount = await Product.countDocuments({ categoryId: category._id });
    if (linkedProductCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete category with ${linkedProductCount} linked product(s).`,
      });
    }

    await Category.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
