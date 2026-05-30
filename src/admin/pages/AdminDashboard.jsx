import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { adminAPI } from "../../api";
import { motion, AnimatePresence } from "framer-motion";
import "../style/adminDashboard.css";

const STATUS_CLASS = {
  approved: "ad-badge ad-badge--green",
  pending: "ad-badge ad-badge--gold",
  rejected: "ad-badge ad-badge--blue",
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentArtists, setRecentArtists] = useState([]);
  const [liveOrders, setLiveOrders] = useState([]);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashboardRes, usersRes, artistsRes, ordersRes] = await Promise.all([
        adminAPI.getDashboard(),
        adminAPI.getAdminUsers({ role: "user" }),
        adminAPI.getAdminArtists(),
        adminAPI.getAdminOrders(), // Fetch all orders for the monitor
      ]);

      setStats(dashboardRes.data?.data?.stats || {});
      setRecentUsers((usersRes.data?.data || []).slice(0, 5));
      setRecentArtists((artistsRes.data?.data || []).slice(0, 5));
      setLiveOrders((ordersRes.data?.data || []).slice(0, 10)); // Top 10 recent orders
    } catch (error) {
      console.error("Dashboard load failed:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();

    const handleRealTimeEvent = () => {
      // Refresh dashboard data on any relevant socket event
      loadDashboard();
    };

    window.addEventListener('new_order_received', handleRealTimeEvent);
    window.addEventListener('order_updated', handleRealTimeEvent);

    return () => {
      window.removeEventListener('new_order_received', handleRealTimeEvent);
      window.removeEventListener('order_updated', handleRealTimeEvent);
    };
  }, [loadDashboard]);

  const cards = useMemo(
    () => [
      { key: "users", label: "Total Users", value: stats.totalUsers || 0, icon: "👥", mod: "users", route: "/admin/users" },
      { key: "artists", label: "Total Artists", value: stats.totalArtists || 0, icon: "🎨", mod: "artists", route: "/admin/artists" },
      { key: "active", label: "Active Accounts", value: stats.activeUsers || 0, icon: "✅", mod: "products", route: "/admin/users" },
      { key: "blocked", label: "Blocked Accounts", value: stats.blockedUsers || 0, icon: "🚫", mod: "orders", route: "/admin/users" },
    ],
    [stats]
  );

  const totalStatus = Number(stats.activeUsers || 0) + Number(stats.blockedUsers || 0);
  const activePct = totalStatus ? Math.round((Number(stats.activeUsers || 0) / totalStatus) * 100) : 0;
  const blockedPct = totalStatus ? 100 - activePct : 0;

  return (
    <div className="ad-page">
      <div className="ad-body">
        {/* Welcome Header */}
        <div className="ad-welcome">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h2 className="ad-welcome-title">Platform Command Center 👋</h2>
            <p className="ad-welcome-sub">Monitor live activity, verify artists, and maintain marketplace integrity.</p>
            <div className="ad-quick-actions">
              <button className="ad-btn ad-btn--primary" onClick={() => navigate("/admin/orders")}>Live Order Monitor</button>
              <button className="ad-btn" onClick={() => navigate("/admin/artists")}>Manage Artists</button>
              <button className="ad-btn" onClick={() => navigate("/admin/products")}>Product Approvals</button>
            </div>
          </motion.div>
          <div className="ad-welcome-date">
            <span className="live-indicator">LIVE</span>
            {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="ad-stats">
          {cards.map((s, i) => (
            <motion.div 
              key={s.key} 
              className={`ad-stat ad-stat--${s.mod}`} 
              onClick={() => navigate(s.route)}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <div className="ad-stat-icon">{s.icon}</div>
              <div>
                <div className="ad-stat-val">{loading ? "..." : Number(s.value).toLocaleString()}</div>
                <div className="ad-stat-label">{s.label}</div>
              </div>
              <div className="ad-stat-arrow">›</div>
            </motion.div>
          ))}
        </div>

        {/* Main Content Panels */}
        <div className="ad-panels">
          {/* Live Order Monitor */}
          <div className="ad-panel ad-panel--wide">
            <div className="ad-panel-header">
              <h3 className="ad-panel-title">📡 Live Order Feed</h3>
              <button className="ad-btn" onClick={() => navigate("/admin/orders")}>View All Orders ›</button>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Artist</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {liveOrders.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: "center", padding: "40px" }}>No orders placed yet</td>
                      </tr>
                    ) : (
                      liveOrders.map((order) => (
                        <motion.tr 
                          key={order._id}
                          initial={{ opacity: 0, background: "#f1f5f9" }}
                          animate={{ opacity: 1, background: "transparent" }}
                        >
                          <td className="ad-mono">#{order.orderNumber || order._id.slice(-8).toUpperCase()}</td>
                          <td>{order.userId?.name || "Customer"}</td>
                          <td>{order.items[0]?.artistId?.name || "Artist"}</td>
                          <td style={{ fontWeight: "700" }}>₹{order.totalAmount.toLocaleString()}</td>
                          <td>
                            <span className={`ad-status-pill ad-status-pill--${order.status}`}>
                              {order.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column Panels */}
          <div className="ad-panel-col">
            {/* Account Status Gauge */}
            <div className="ad-panel">
              <div className="ad-panel-header">
                <h3 className="ad-panel-title">🔒 Platform Security</h3>
              </div>
              <div className="ad-panel-body">
                <div className="ad-progress-row">
                  <div className="ad-progress-head"><span>Verified Accounts</span><strong>{activePct}%</strong></div>
                  <div className="ad-progress-track"><div className="ad-progress-fill ad-progress-fill--active" style={{ width: `${activePct}%` }} /></div>
                </div>
                <div className="ad-progress-row">
                  <div className="ad-progress-head"><span>Restricted</span><strong>{blockedPct}%</strong></div>
                  <div className="ad-progress-track"><div className="ad-progress-fill ad-progress-fill--blocked" style={{ width: `${blockedPct}%` }} /></div>
                </div>
                <div className="ad-progress-summary">
                  <span>Active: {stats.activeUsers || 0}</span>
                  <span>Blocked: {stats.blockedUsers || 0}</span>
                </div>
              </div>
            </div>

            {/* Recent Artists */}
            <div className="ad-panel">
              <div className="ad-panel-header">
                <h3 className="ad-panel-title">🎨 New Artist Partners</h3>
              </div>
              <div className="ad-panel-body">
                {recentArtists.map((a, i) => (
                  <div className="ad-artist-row" key={a._id}>
                    <div className="ad-avatar">{a.name[0]}</div>
                    <div style={{ flex: 1 }}>
                      <div className="ad-user-name">{a.name}</div>
                      <div className="ad-user-sub">{a.craftCategory || "Craft Artist"}</div>
                    </div>
                    <span className="ad-joined">{a.status}</span>
                  </div>
                ))}
                {!recentArtists.length && <div className="ad-empty">No recent signups.</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <style>{`
        .live-indicator {
          background: #ef4444;
          color: white;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 800;
          margin-right: 10px;
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
        .ad-status-pill {
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .ad-status-pill--pending { background: #fef3c7; color: #d97706; }
        .ad-status-pill--accepted { background: #dbeafe; color: #2563eb; }
        .ad-status-pill--shipped { background: #e0e7ff; color: #4f46e5; }
        .ad-status-pill--delivered { background: #dcfce7; color: #16a34a; }
        .ad-avatar {
          width: 36px;
          height: 36px;
          background: #f1f5f9;
          border-radius: 50%;
          display: flex;
          alignItems: center;
          justifyContent: center;
          font-weight: 700;
          color: #64748b;
          margin-right: 12px;
        }
      `}</style>
    </div>
  );
};

export default AdminDashboard;
