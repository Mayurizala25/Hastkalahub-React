import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { userAPI } from "../../api";
import OrderTimeline from "../../components/OrderTimeline";
import "../../admin/style/managecategory.css";

// Status Badge Component
const StatusBadge = ({ status }) => {
  const statusConfig = {
    pending: { bg: "#FEF3C7", text: "#D97706", emoji: "⏳" },
    accepted: { bg: "#DBEAFE", text: "#0284C7", emoji: "✓" },
    processing: { bg: "#E0E7FF", text: "#4F46E5", emoji: "⚙️" },
    packed: { bg: "#F3E8FF", text: "#7C3AED", emoji: "📦" },
    shipped: { bg: "#FEED7D", text: "#D97706", emoji: "🚚" },
    out_for_delivery: { bg: "#FED7AA", text: "#B45309", emoji: "📍" },
    delivered: { bg: "#DCFCE7", text: "#16A34A", emoji: "🎉" },
    cancelled: { bg: "#FEE2E2", text: "#DC2626", emoji: "✕" },
    returned: { bg: "#DDD6FE", text: "#6366F1", emoji: "↩️" },
  };
  const config = statusConfig[status] || statusConfig.pending;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "6px 12px",
        borderRadius: "20px",
        background: config.bg,
        color: config.text,
        fontWeight: "600",
        fontSize: "12px",
        textTransform: "capitalize",
      }}
    >
      <span>{config.emoji}</span>
      {status.replace(/_/g, ' ')}
    </span>
  );
};

// Order Detail Modal Component
function OrderDetailModal({ order, onClose }) {
  if (!order) return null;

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0, 0, 0, 0.6)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999,
      padding: "20px",
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        style={{
          background: "white",
          borderRadius: "24px",
          width: "100%",
          maxWidth: "800px",
          maxHeight: "90vh",
          overflow: "hidden",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Modal Header */}
        <div style={{ 
          padding: "24px 32px", 
          borderBottom: "1px solid #f1f5f9", 
          display: "flex", 
          justifyContent: "space-between", 
          alignItems: "center",
          background: "#fafafa"
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "800", color: "#1e293b" }}>
              Order Details
            </h2>
            <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "14px" }}>
              Order ID: <span style={{ color: "#6366f1", fontWeight: "600" }}>{order.orderNumber || order._id.slice(-8).toUpperCase()}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "#f1f5f9",
              border: "none",
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              fontSize: "20px",
              cursor: "pointer",
              color: "#64748b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s"
            }}
            onMouseOver={(e) => e.target.style.background = "#e2e8f0"}
            onMouseOut={(e) => e.target.style.background = "#f1f5f9"}
          >
            ×
          </button>
        </div>

        {/* Modal Content */}
        <div style={{ padding: "32px", overflowY: "auto", flex: 1 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px" }}>
            {/* Left Column: Timeline & Items */}
            <div>
              <OrderTimeline order={order} />
              
              <div style={{ marginTop: "32px" }}>
                <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: "700", color: "#334155" }}>
                  Items ({order.items.length})
                </h3>
                <div style={{ border: "1px solid #f1f5f9", borderRadius: "16px", overflow: "hidden" }}>
                  {order.items.map((item, idx) => (
                    <div key={idx} style={{
                      padding: "16px",
                      borderBottom: idx < order.items.length - 1 ? "1px solid #f1f5f9" : "none",
                      display: "flex",
                      gap: "16px",
                      alignItems: "center",
                    }}>
                      <div style={{ 
                        width: "60px", 
                        height: "60px", 
                        background: "#f8fafc", 
                        borderRadius: "12px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "24px"
                      }}>
                        📦
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: "0 0 4px 0", fontWeight: "600", fontSize: "14px", color: "#1e293b" }}>
                          {item.title}
                        </p>
                        <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                          Qty: {item.quantity} × ₹{item.price.toLocaleString()}
                        </p>
                      </div>
                      <span style={{ fontWeight: "700", color: "#1e293b" }}>
                        ₹{(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Address & Summary */}
            <div>
              <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: "700", color: "#334155" }}>
                Shipping Details
              </h3>
              <div style={{
                background: "#f8fafc",
                borderRadius: "16px",
                padding: "20px",
                fontSize: "14px",
                lineHeight: "1.6",
                border: "1px solid #f1f5f9"
              }}>
                <p style={{ margin: "0 0 8px 0", fontWeight: "700", color: "#1e293b", fontSize: "16px" }}>
                  {order.shippingAddress.fullName}
                </p>
                <p style={{ margin: 0, color: "#475569" }}>
                  {order.shippingAddress.address}<br />
                  {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zip}
                </p>
                <p style={{ margin: "16px 0 0 0", color: "#1e293b", fontWeight: "600" }}>
                  📞 {order.shippingAddress.phone}
                </p>
              </div>

              <div style={{ marginTop: "32px" }}>
                <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: "700", color: "#334155" }}>
                  Order Summary
                </h3>
                <div style={{ padding: "20px", background: "#fafafa", borderRadius: "16px", border: "1px solid #f1f5f9" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", color: "#64748b" }}>
                    <span>Subtotal</span>
                    <span>₹{order.subtotal.toLocaleString()}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px", color: "#64748b" }}>
                    <span>Shipping Fee</span>
                    <span>{order.shippingFee === 0 ? "FREE" : `₹${order.shippingFee}`}</span>
                  </div>
                  <div style={{ margin: "12px 0", borderTop: "1px dashed #cbd5e1" }} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", fontWeight: "800", color: "#1e293b" }}>
                    <span>Total</span>
                    <span style={{ color: "#6366f1" }}>₹{order.totalAmount.toLocaleString()}</span>
                  </div>
                  <div style={{ 
                    marginTop: "16px", 
                    padding: "10px", 
                    background: "#f1f5f9", 
                    borderRadius: "8px", 
                    fontSize: "12px", 
                    color: "#475569",
                    textAlign: "center"
                  }}>
                    Payment Method: <strong>{order.paymentMethod?.toUpperCase() || 'COD'}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div style={{ padding: "20px 32px", borderTop: "1px solid #f1f5f9", textAlign: "right" }}>
          <button
            onClick={onClose}
            style={{
              padding: "12px 32px",
              borderRadius: "12px",
              background: "#1e293b",
              color: "white",
              border: "none",
              fontSize: "14px",
              fontWeight: "700",
              cursor: "pointer",
              transition: "transform 0.2s"
            }}
            onMouseOver={(e) => e.target.style.transform = "scale(1.02)"}
            onMouseOut={(e) => e.target.style.transform = "scale(1)"}
          >
            Close Details
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function MyOrders() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const pageSize = 10;

  const fetchOrders = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await userAPI.getOrders();
      const latestOrders = response.data?.data || [];
      setOrders(latestOrders);
      return latestOrders;
    } catch (error) {
      console.error("Failed to load orders:", error);
      toast.error(t("orders.loadFailed", "Failed to load orders"));
      return [];
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchOrders();

    // Socket real-time update listener
    const handleOrderUpdate = () => fetchOrders(false);

    const handleNewOrder = () => {
      fetchOrders(false); // Refresh list silently
    };

    window.addEventListener('order_updated', handleOrderUpdate);
    window.addEventListener('new_order_received', handleNewOrder);

    return () => {
      window.removeEventListener('order_updated', handleOrderUpdate);
      window.removeEventListener('new_order_received', handleNewOrder);
    };
  }, [fetchOrders, selectedOrder]);

  // Filter logic
  const filtered = useMemo(() => {
    return orders.filter((order) => {
      const q = search.toLowerCase();
      const idMatch = (order.orderNumber || order._id).toLowerCase().includes(q);
      const itemMatch = order.items.some((item) =>
        item.title?.toLowerCase().includes(q)
      );
      const statusMatch =
        filterStatus === "All" ||
        order.status === filterStatus.toLowerCase();
      return (idMatch || itemMatch) && statusMatch;
    });
  }, [orders, search, filterStatus]);

  // Pagination
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [search, filterStatus]);

  // Stats
  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    active: orders.filter((o) => !["delivered", "cancelled", "returned"].includes(o.status)).length,
    delivered: orders.filter((o) => o.status === "delivered").length,
  };

  const statusOptions = ["All", "pending", "accepted", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"];

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", paddingBottom: "60px" }}>
      {/* Header Section */}
      <div style={{
        padding: "40px 24px",
        background: "linear-gradient(135deg, #1e293b 0%, #334155 100%)",
        color: "white",
        marginBottom: "32px"
      }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            style={{ margin: 0, fontSize: "32px", fontWeight: "900", letterSpacing: "-1px" }}
          >
            My Orders
          </motion.h1>
          <p style={{ margin: "8px 0 0 0", opacity: 0.7, fontSize: "16px" }}>
            Track and manage your handcrafted গুজরাতি purchases
          </p>
        </div>
      </div>

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 24px" }}>
        {/* Stats Row */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "20px",
          marginBottom: "32px"
        }}>
          {[
            { label: "Total Orders", value: stats.total, color: "#6366f1", icon: "📦" },
            { label: "Pending Orders", value: stats.pending, color: "#f59e0b", icon: "⏳" },
            { label: "Active Shipments", value: stats.active, color: "#3b82f6", icon: "🚚" },
            { label: "Completed", value: stats.delivered, color: "#10b981", icon: "✅" },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              style={{
                background: "white",
                padding: "24px",
                borderRadius: "20px",
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
                border: `1px solid #f1f5f9`,
                display: "flex",
                alignItems: "center",
                gap: "20px"
              }}
            >
              <div style={{ 
                width: "56px", 
                height: "56px", 
                borderRadius: "16px", 
                background: `${stat.color}10`, 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "center",
                fontSize: "24px"
              }}>
                {stat.icon}
              </div>
              <div>
                <p style={{ margin: 0, fontSize: "14px", color: "#64748b", fontWeight: "600" }}>{stat.label}</p>
                <p style={{ margin: 0, fontSize: "28px", fontWeight: "800", color: "#1e293b" }}>{stat.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Filters & Search */}
        <div style={{
          background: "white",
          padding: "24px",
          borderRadius: "20px",
          boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
          marginBottom: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "20px",
          border: "1px solid #f1f5f9"
        }}>
          <div style={{ position: "relative", flex: 1, minWidth: "300px" }}>
            <span style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}>🔍</span>
            <input
              type="text"
              placeholder="Search by Order ID or Product Name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%",
                padding: "14px 14px 14px 48px",
                borderRadius: "12px",
                border: "2px solid #f1f5f9",
                outline: "none",
                fontSize: "14px",
                transition: "all 0.2s"
              }}
              onFocus={(e) => e.target.style.borderColor = "#6366f1"}
              onBlur={(e) => e.target.style.borderColor = "#f1f5f9"}
            />
          </div>

          <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "4px" }}>
            {statusOptions.slice(0, 6).map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                style={{
                  padding: "10px 18px",
                  borderRadius: "10px",
                  border: "none",
                  background: filterStatus === s ? "#6366f1" : "#f1f5f9",
                  color: filterStatus === s ? "white" : "#475569",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all 0.2s"
                }}
              >
                {s.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Orders Table */}
        <div style={{
          background: "white",
          borderRadius: "24px",
          boxShadow: "0 10px 15px -3px rgba(0,0,0,0.05)",
          overflow: "hidden",
          border: "1px solid #f1f5f9"
        }}>
          {loading ? (
            <div style={{ padding: "80px", textAlign: "center" }}>
              <div style={{ display: "inline-block", width: "40px", height: "40px", border: "4px solid #f1f5f9", borderTopColor: "#6366f1", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              <p style={{ marginTop: "16px", color: "#64748b" }}>Loading your orders...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: "80px", textAlign: "center" }}>
              <div style={{ fontSize: "64px", marginBottom: "16px" }}>🛍️</div>
              <h3 style={{ margin: 0, color: "#1e293b", fontSize: "20px" }}>No orders found</h3>
              <p style={{ color: "#64748b", marginTop: "8px" }}>Time to explore our unique collection!</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "1px solid #f1f5f9" }}>
                    <th style={{ padding: "20px", textAlign: "left", fontSize: "13px", color: "#64748b", fontWeight: "700" }}>ORDER ID</th>
                    <th style={{ padding: "20px", textAlign: "left", fontSize: "13px", color: "#64748b", fontWeight: "700" }}>PRODUCT</th>
                    <th style={{ padding: "20px", textAlign: "left", fontSize: "13px", color: "#64748b", fontWeight: "700" }}>AMOUNT</th>
                    <th style={{ padding: "20px", textAlign: "left", fontSize: "13px", color: "#64748b", fontWeight: "700" }}>STATUS</th>
                    <th style={{ padding: "20px", textAlign: "left", fontSize: "13px", color: "#64748b", fontWeight: "700" }}>DATE</th>
                    <th style={{ padding: "20px", textAlign: "center", fontSize: "13px", color: "#64748b", fontWeight: "700" }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((order) => (
                    <motion.tr 
                      key={order._id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      style={{ borderBottom: "1px solid #f8fafc", transition: "all 0.2s" }}
                      onMouseOver={(e) => e.currentTarget.style.background = "#fafafa"}
                      onMouseOut={(e) => e.currentTarget.style.background = "white"}
                    >
                      <td style={{ padding: "20px" }}>
                        <span style={{ fontWeight: "700", color: "#6366f1", background: "#eef2ff", padding: "4px 8px", borderRadius: "6px", fontSize: "13px" }}>
                          #{order.orderNumber || order._id.slice(-8).toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: "20px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <div style={{ width: "40px", height: "40px", borderRadius: "8px", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" }}>🎨</div>
                          <div>
                            <p style={{ margin: 0, fontWeight: "600", color: "#1e293b", fontSize: "14px" }}>{order.items[0]?.title}</p>
                            {order.items.length > 1 && (
                              <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8" }}>+ {order.items.length - 1} more items</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "20px" }}>
                        <span style={{ fontWeight: "800", color: "#1e293b" }}>₹{order.totalAmount.toLocaleString()}</span>
                      </td>
                      <td style={{ padding: "20px" }}>
                        <StatusBadge status={order.status} />
                      </td>
                      <td style={{ padding: "20px", color: "#64748b", fontSize: "14px" }}>
                        {new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td style={{ padding: "20px", textAlign: "center" }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedOrder(order);
                          }}
                          style={{
                            padding: "10px 24px",
                            borderRadius: "12px",
                            background: "#6366f1",
                            border: "none",
                            color: "white",
                            fontSize: "13px",
                            fontWeight: "700",
                            cursor: "pointer",
                            transition: "all 0.2s",
                            boxShadow: "0 4px 6px -1px rgba(99, 102, 241, 0.2)",
                          }}
                          onMouseOver={(e) => { e.target.style.transform = "translateY(-2px)"; e.target.style.background = "#4f46e5"; }}
                          onMouseOut={(e) => { e.target.style.transform = "translateY(0)"; e.target.style.background = "#6366f1"; }}
                        >
                          View Order
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div style={{ padding: "24px", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "center", gap: "12px" }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{ padding: "10px 20px", borderRadius: "10px", border: "1px solid #e2e8f0", background: page === 1 ? "#f8fafc" : "white", cursor: page === 1 ? "not-allowed" : "pointer" }}
              >
                Previous
              </button>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "700", color: "#1e293b" }}>
                Page {page} of {totalPages}
              </div>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                style={{ padding: "10px 20px", borderRadius: "10px", border: "1px solid #e2e8f0", background: page === totalPages ? "#f8fafc" : "white", cursor: page === totalPages ? "not-allowed" : "pointer" }}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal Overlay */}
      <AnimatePresence>
        {selectedOrder && (
          <OrderDetailModal
            order={selectedOrder}
            onClose={() => setSelectedOrder(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
