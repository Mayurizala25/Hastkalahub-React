const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Order = require('../models/Order');
const Product = require('../models/Product');

const normalizeString = (value = '') => value.toString().trim();
const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

const buildSnapshotItem = (product, quantity) => ({
  productId: product._id,
  title: product.title,
  price: Number(product.price || 0),
  quantity: Number(quantity || 1),
  image: Array.isArray(product.images) && product.images.length ? product.images[0] : '',
  artistId: product.createdBy || product.artistId,
  categoryId: product.categoryId,
});

const populateOrder = (orderQuery) => orderQuery
  .populate('userId', 'name email phone city state')
  .populate('customerId', 'name email phone city state')
  .populate('artistId', 'name email phone city state craftCategory status')
  .populate('items.productId', 'title images price stock approvalStatus isActive createdAt')
  .populate('items.artistId', 'name email city state craftCategory status')
  .populate('items.categoryId', 'name');

const generateOrderNumber = () => {
  const prefix = 'HKH';
  const random = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${random}`;
};

const createOrder = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
    }

    const userId = req.user?.id;
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const shippingAddress = req.body.shippingAddress || {};
    const paymentMethod = req.body.paymentMethod || 'cod';

    if (!userId || !isValidObjectId(userId)) {
      return res.status(400).json({ success: false, message: 'User authentication failed' });
    }

    if (!items.length) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    const requiredFields = ['fullName', 'phone', 'address', 'city', 'state', 'zip'];
    const hasAllAddressFields = requiredFields.every((field) => normalizeString(shippingAddress[field] || ''));
    if (!hasAllAddressFields) {
      return res.status(400).json({ success: false, message: 'Complete shipping address is required' });
    }

    // Group items by artistId
    const artistGroups = {};
    
    for (const item of items) {
      const productId = item.productId || item._id;
      const quantity = Number(item.quantity || 1);
      
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product ${productId} not found` });
      }

      if (product.approvalStatus !== 'approved' || !product.isActive) {
        return res.status(400).json({ success: false, message: `Product ${product.title} is not available` });
      }

      if (Number(product.stock) < quantity) {
        return res.status(400).json({ success: false, message: `Not enough stock for ${product.title}` });
      }

      const artistId = (product.createdBy || product.artistId).toString();
      if (!artistGroups[artistId]) {
        artistGroups[artistId] = {
          items: [],
          subtotal: 0
        };
      }

      const snapshot = buildSnapshotItem(product, quantity);
      artistGroups[artistId].items.push(snapshot);
      artistGroups[artistId].subtotal += snapshot.price * snapshot.quantity;
    }

    const createdOrders = [];
    const io = req.app.get('io');

    // Create a separate order for each artist
    for (const artistId in artistGroups) {
      const { items: groupItems, subtotal } = artistGroups[artistId];
      const shippingFee = subtotal >= 2000 ? 0 : 99;
      const totalAmount = subtotal + shippingFee;

      const order = await Order.create({
        orderNumber: generateOrderNumber(),
        userId,
        customerId: userId,
        artistId,
        items: groupItems,
        shippingAddress: {
          fullName: normalizeString(shippingAddress.fullName),
          phone: normalizeString(shippingAddress.phone),
          address: normalizeString(shippingAddress.address),
          city: normalizeString(shippingAddress.city),
          state: normalizeString(shippingAddress.state),
          zip: normalizeString(shippingAddress.zip),
        },
        paymentMethod,
        status: 'pending',
        subtotal,
        shippingFee,
        totalAmount,
      });

      // Update stocks
      await Promise.all(
        groupItems.map((item) => Product.updateOne(
          { _id: item.productId },
          { $inc: { stock: -item.quantity } }
        ))
      );

      const populated = await populateOrder(Order.findById(order._id));
      createdOrders.push(populated);

      // Notify artist and admin via socket
      if (io) {
        io.to(artistId).emit('new_order', { order: populated });
        io.to('admin_room').emit('new_order', { order: populated });
      }
    }

    return res.status(201).json({
      success: true,
      message: `Successfully placed ${createdOrders.length} order(s)`,
      orders: createdOrders,
      data: createdOrders,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

const fetchOrders = (query) => populateOrder(
  Order.find(query).sort({ createdAt: -1 })
);

const getMyOrders = async (req, res) => {
  try {
    const orders = await fetchOrders({ $or: [{ customerId: req.user.id }, { userId: req.user.id }] });
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

const getArtistOrders = async (req, res) => {
  try {
    const orders = await fetchOrders({ $or: [{ artistId: req.user.id }, { 'items.artistId': req.user.id }] });
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

const getAdminOrders = async (req, res) => {
  try {
    const orders = await fetchOrders({});
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const userId = req.user?.id;
    const userRole = req.user?.role;

    // Allow admins to update any order. Artists can update only their own orders.
    if (userRole === 'artist') {
      const isArtistOrder = String(order.artistId || '') === String(userId) || order.items.some((item) => String(item.artistId) === String(userId));
      if (!isArtistOrder) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this order' });
      }
    } else if (userRole === 'admin') {
      // admin allowed
    } else {
      return res.status(403).json({ success: false, message: 'Access denied for this role' });
    }

    const validStatuses = [
      'pending', 'accepted', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'
    ];

    const statusTransitions = {
      'pending': ['accepted', 'cancelled'],
      'accepted': ['processing', 'cancelled'],
      'processing': ['packed', 'cancelled'],
      'packed': ['shipped', 'cancelled'],
      'shipped': ['out_for_delivery', 'cancelled'],
      'out_for_delivery': ['delivered', 'cancelled'],
      'delivered': ['returned'],
      'cancelled': [],
      'returned': []
    };

    const newStatus = String(req.body.status || '').toLowerCase();
    if (!validStatuses.includes(newStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    // Validate transition
    const allowedNext = statusTransitions[order.status] || [];
    if (!allowedNext.includes(newStatus)) {
      return res.status(400).json({ 
        success: false, 
        message: `Cannot move order from ${order.status} to ${newStatus}` 
      });
    }

    const notes = String(req.body.notes || '').trim();
    const updatedBy = req.body.updatedBy || userRole || 'system';
    const trackingNumber = String(req.body.trackingNumber || '').trim();

    const historyEntry = {
      status: newStatus,
      timestamp: new Date(),
      updatedBy,
      updatedById: userId,
      notes: notes || `Status updated to ${newStatus}`,
    };

    order.statusHistory.push(historyEntry);
    order.timeline.push(historyEntry);

    order.status = newStatus;
    // persist top-level notes and tracking info for easy querying
    if (notes) order.notes = notes;
    if (trackingNumber) order.trackingNumber = trackingNumber;

    if (newStatus === 'shipped') {
      if (!order.estimatedDelivery) {
        const d = new Date();
        d.setDate(d.getDate() + 7);
        order.estimatedDelivery = d;
      }
    }

    await order.save({ validateBeforeSave: false });
    const populated = await populateOrder(Order.findById(order._id));

    // Real-time notification
    const io = req.app.get('io');
    if (io) {
      const customerRoom = String(order.customerId || order.userId || '');
      const artistRooms = [String(order.artistId || '')].filter(Boolean);

      // Notify customer
      if (customerRoom) {
        io.to(customerRoom).emit('order_update', { order: populated });
      }
      // Notify admin
      io.to('admin_room').emit('order_update', { order: populated });
      // Notify artist
      if (artistRooms.length) {
        artistRooms.forEach((roomId) => io.to(roomId).emit('order_update', { order: populated }));
      } else {
        order.items.forEach(item => {
          io.to(item.artistId.toString()).emit('order_update', { order: populated });
        });
      }
    }

    res.json({ success: true, data: populated, message: 'Order status updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getOrderDetails = async (req, res) => {
  try {
    const orderId = req.params.id;
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID' });
    }

    const order = await populateOrder(Order.findById(orderId));
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Check authorization: user can view their own orders, artists can view their items, admin can view all
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (userRole !== 'admin') {
      const isUserOrder = String(order.customerId?._id || order.userId?._id || order.userId) === String(userId);
      const isArtistOrder = String(order.artistId?._id || order.artistId) === String(userId) || order.items.some((item) => item.artistId._id.toString() === userId);

      if (!isUserOrder && !isArtistOrder) {
        return res.status(403).json({ success: false, message: 'Not authorized to view this order' });
      }
    }

    res.json({ success: true, data: order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

const getArtistOrderStats = async (req, res) => {
  try {
    const artistId = req.user?.id;

    const allOrders = await Order.find({ 'items.artistId': artistId });

    const stats = {
      total: allOrders.length,
      pending: allOrders.filter((o) => o.status === 'pending').length,
      accepted: allOrders.filter((o) => o.status === 'accepted').length,
      processing: allOrders.filter((o) => o.status === 'processing').length,
      packed: allOrders.filter((o) => o.status === 'packed').length,
      shipped: allOrders.filter((o) => o.status === 'shipped').length,
      outForDelivery: allOrders.filter((o) => o.status === 'out_for_delivery').length,
      delivered: allOrders.filter((o) => o.status === 'delivered').length,
      cancelled: allOrders.filter((o) => o.status === 'cancelled').length,
      returned: allOrders.filter((o) => o.status === 'returned').length,
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getArtistOrders,
  getAdminOrders,
  updateOrderStatus,
  getOrderDetails,
  getArtistOrderStats,
};