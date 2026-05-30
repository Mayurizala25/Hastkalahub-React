import React, { useEffect, useMemo, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { artistAPI } from "../../api";
import OrderTimeline from "../../components/OrderTimeline";
import { motion, AnimatePresence } from "framer-motion";
import "../style/ArtistOrders.css";

const STATUS_CONFIG = {
  pending: { badge: "badge-warning", label: "Pending", emoji: "⏳", nextStatus: "accepted" },
  accepted: { badge: "badge-info", label: "Accepted", emoji: "✓", nextStatus: "processing" },
  processing: { badge: "badge-info", label: "Processing", emoji: "⚙️", nextStatus: "packed" },
  packed: { badge: "badge-purple", label: "Packed", emoji: "📦", nextStatus: "shipped" },
  shipped: { badge: "badge-primary", label: "Shipped", emoji: "🚚", nextStatus: "out_for_delivery" },
  out_for_delivery: { badge: "badge-orange", label: "Out for Delivery", emoji: "📍", nextStatus: "delivered" },
  delivered: { badge: "badge-success", label: "Delivered", emoji: "🎉", nextStatus: null },
  cancelled: { badge: "badge-error", label: "Cancelled", emoji: "✕", nextStatus: null },
  returned: { badge: "badge-gray", label: "Returned", emoji: "↩️", nextStatus: null },
};

export default function ArtistOrders() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [notes, setNotes] = useState("");

  const fetchOrders = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await artistAPI.getOrders();
      const latestOrders = response.data?.data || [];
      setOrders(latestOrders);
      return latestOrders;
    } catch (error) {
      console.error("Failed to load orders:", error);
      toast.error("Failed to load orders");
      return [];
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();

    const handleNewOrder = () => fetchOrders(false);
    const handleOrderUpdate = () => fetchOrders(false);

    window.addEventListener('new_order_received', handleNewOrder);
    window.addEventListener('order_updated', handleOrderUpdate);

    return () => {
      window.removeEventListener('new_order_received', handleNewOrder);
      window.removeEventListener('order_updated', handleOrderUpdate);
    };
  }, [fetchOrders]);

  const handleStatusUpdate = async (orderId, newStatus) => {
    if (newStatus === 'shipped' && !trackingNumber) {
      toast.error("Please enter a tracking number for shipped status");
      return;
    }

    try {
      setUpdatingOrderId(orderId);
      const response = await artistAPI.updateOrderStatus(orderId, {
        status: newStatus,
        notes: notes || `Status updated to ${newStatus} by artist`,
        trackingNumber: newStatus === 'shipped' ? trackingNumber : undefined,
        updatedBy: "artist",
      });
      
      const updatedOrder = response.data?.data;
      if (updatedOrder) {
        await fetchOrders(false);
        if (selectedOrder?.orderId === orderId) {
          setSelectedOrder({
            ...selectedOrder,
            status: newStatus,
            fullOrder: updatedOrder
          });
        }
      }

      toast.success(`Order updated to ${STATUS_CONFIG[newStatus]?.label}`);
      setTrackingNumber("");
      setNotes("");
    } catch (error) {
      console.error("Failed to update order:", error);
      toast.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleDelete = async (orderId, status) => {
    const finalStatuses = ['shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'];
    if (finalStatuses.includes(status)) {
      toast.error('Cannot delete or cancel an order that is already in transit or finalised.');
      return;
    }

    const ok = window.confirm('Are you sure you want to cancel this order? This action cannot be undone.');
    if (!ok) return;

    await handleStatusUpdate(orderId, 'cancelled');
  };

  const tabs = ["All", ...Object.keys(STATUS_CONFIG)];
  
  const filtered = useMemo(() => {
    return orders.filter((order) => {
      const q = search.toLowerCase();
      const matchesStatus = filterStatus === "All" || order.status === filterStatus;
      const matchesSearch = [
        order._id,
        order.orderNumber || "",
        order.userId?.name || "",
        order.shippingAddress?.phone || "",
        order.shippingAddress?.city || "",
        ...order.items.map((item) => item.title),
      ].some((value) => value.toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [orders, search, filterStatus]);

  const counts = useMemo(() => {
    const result = { All: orders.length };
    Object.keys(STATUS_CONFIG).forEach((tab) => {
      result[tab] = orders.filter((o) => o.status === tab).length;
    });
    return result;
  }, [orders]);

  return (
    <div className="artist-orders-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-text">
          <span className="page-eyebrow">Artist Workspace</span>
          <h1 className="page-title">Manage Orders</h1>
          <p className="page-subtitle">Process your handcrafted product sales and track delivery progress</p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="ao-summary">
        {["pending", "accepted", "processing", "shipped", "delivered"].map((status) => (
          <div key={status} className={`ao-summary-chip chip-${status}`}>
            <span className="chip-icon">{STATUS_CONFIG[status]?.emoji}</span>
            <div className="chip-info">
              <span className="chip-label">{STATUS_CONFIG[status]?.label}</span>
              <strong className="chip-count">{counts[status] || 0}</strong>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="ao-tabs-container">
        <div className="ao-tabs">
          {tabs.map((tab) => (
            <button
              key={tab}
              className={`ao-tab ${filterStatus === tab ? "active" : ""}`}
              onClick={() => setFilterStatus(tab)}
            >
              {tab === "All" ? "All Orders" : `${STATUS_CONFIG[tab]?.label}`}
              {counts[tab] > 0 && <span className="ao-tab-count">{counts[tab]}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="ao-search-wrap">
        <span className="ao-search-icon">🔍</span>
        <input
          className="ao-search-input"
          placeholder="Search by Order ID, Customer Name, or Product..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Main Table */}
      <div className="panel shadow-sm">
        {loading ? (
          <div style={{ textAlign: "center", padding: "80px 20px" }}>
            <div className="spinner"></div>
            <p style={{ marginTop: "20px", color: "#64748b" }}>Fetching your orders...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 20px" }}>
            <div style={{ fontSize: "64px", marginBottom: "20px" }}>📦</div>
            <h3 style={{ color: "#1e293b" }}>No orders found</h3>
            <p style={{ color: "#94a3b8" }}>{search ? "No matches for your search" : "New orders will appear here"}</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ORDER ID</th>
                  <th>CUSTOMER</th>
                  <th>PRODUCTS</th>
                  <th>TOTAL</th>
                  <th>DATE</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <span className="ao-order-id">#{order.orderNumber || order._id.slice(-8).toUpperCase()}</span>
                    </td>
                    <td>
                      <div className="customer-info">
                        <strong>{order.userId?.name || "Customer"}</strong>
                        <span>{order.shippingAddress?.city}</span>
                      </div>
                    </td>
                    <td>
                      <div className="items-info">
                        {order.items[0]?.title}
                        {order.items.length > 1 && <span className="items-more">+{order.items.length - 1} more</span>}
                      </div>
                    </td>
                    <td>
                      <span className="ao-amount">₹{order.totalAmount.toLocaleString()}</span>
                    </td>
                    <td>
                      <span className="ao-date">{new Date(order.createdAt).toLocaleDateString()}</span>
                    </td>
                    <td>
                      <span className={`ao-status-pill ao-status-pill--${order.status}`}>
                        {STATUS_CONFIG[order.status]?.label}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons-row">
                        <button
                          className="ao-action-btn"
                          onClick={() => setSelectedOrder({ orderId: order._id, status: order.status, fullOrder: order })}
                          disabled={updatingOrderId === order._id}
                        >
                          {updatingOrderId === order._id ? 'Processing...' : 'Process'}
                        </button>

                        <button
                          className="ao-delete-btn"
                          onClick={() => handleDelete(order._id, order.status)}
                          disabled={updatingOrderId === order._id || ['shipped','out_for_delivery','delivered','cancelled','returned'].includes(order.status)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Management Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
            <motion.div 
              className="modal-content-large"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>Manage Order #{selectedOrder.fullOrder.orderNumber || selectedOrder.orderId.slice(-8).toUpperCase()}</h2>
                <button className="close-btn" onClick={() => setSelectedOrder(null)}>×</button>
              </div>

              <div className="modal-body">
                <div className="modal-grid">
                  <div className="modal-main">
                    <OrderTimeline order={selectedOrder.fullOrder} />
                    
                    <div className="section-title">Order Items</div>
                    <div className="items-list">
                      {selectedOrder.fullOrder.items.map((item, idx) => (
                        <div key={idx} className="item-row">
                          <div className="item-details">
                            <span className="item-name">{item.title}</span>
                            <span className="item-meta">Qty: {item.quantity} × ₹{item.price}</span>
                          </div>
                          <span className="item-total">₹{(item.price * item.quantity).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="modal-sidebar">
                    <div className="section-title">Update Workflow</div>
                    
                    <div className="status-actions">
                      <div className="status-label">Current: <strong>{STATUS_CONFIG[selectedOrder.status]?.label}</strong></div>
                      
                      {selectedOrder.status === 'shipped' || selectedOrder.status === 'out_for_delivery' || selectedOrder.status === 'delivered' || selectedOrder.status === 'cancelled' || selectedOrder.status === 'returned' ? (
                        <div className="status-locked">Final or in-transit status reached.</div>
                      ) : (
                        <>
                          <div className="action-hint">Next available step:</div>
                          <button 
                            className={`next-step-btn btn-${STATUS_CONFIG[selectedOrder.status]?.nextStatus}`}
                            onClick={() => handleStatusUpdate(selectedOrder.orderId, STATUS_CONFIG[selectedOrder.status].nextStatus)}
                            disabled={updatingOrderId === selectedOrder.orderId}
                          >
                            {updatingOrderId === selectedOrder.orderId ? "Updating..." : `Move to ${STATUS_CONFIG[STATUS_CONFIG[selectedOrder.status].nextStatus]?.label}`}
                          </button>

                          {STATUS_CONFIG[selectedOrder.status].nextStatus === 'shipped' && (
                            <div className="tracking-input-wrap">
                              <label>Tracking Number *</label>
                              <input 
                                type="text" 
                                placeholder="Enter Courier ID / Tracking #" 
                                value={trackingNumber}
                                onChange={(e) => setTrackingNumber(e.target.value)}
                                className="tracking-input"
                              />
                            </div>
                          )}

                          <div className="notes-input-wrap">
                            <label>Internal Notes</label>
                            <textarea 
                              placeholder="Add a note about this update..."
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              className="notes-input"
                            />
                          </div>

                          <div className="danger-zone">
                            <button 
                              className="cancel-order-btn"
                              onClick={() => handleStatusUpdate(selectedOrder.orderId, 'cancelled')}
                            >
                              Cancel Order
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="shipping-info-box">
                      <div className="section-title-sm">Shipping To</div>
                      <p><strong>{selectedOrder.fullOrder.shippingAddress.fullName}</strong></p>
                      <p>{selectedOrder.fullOrder.shippingAddress.address}</p>
                      <p>{selectedOrder.fullOrder.shippingAddress.city}, {selectedOrder.fullOrder.shippingAddress.state}</p>
                      <p>📞 {selectedOrder.fullOrder.shippingAddress.phone}</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
