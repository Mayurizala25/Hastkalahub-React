import React, { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { adminAPI } from "../../api";
import OrderTimeline from "../../components/OrderTimeline";
import "../style/manageorders.css";

const STATUS_CONFIG = {
  pending: { label: "Pending", emoji: "⏳", color: "#f59e0b" },
  accepted: { label: "Accepted", emoji: "✓", color: "#14b8a6" },
  processing: { label: "Processing", emoji: "⚙️", color: "#6366f1" },
  packed: { label: "Packed", emoji: "📦", color: "#8b5cf6" },
  shipped: { label: "Shipped", emoji: "🚚", color: "#2563eb" },
  out_for_delivery: { label: "Out for Delivery", emoji: "📍", color: "#f97316" },
  delivered: { label: "Delivered", emoji: "🎉", color: "#16a34a" },
  cancelled: { label: "Cancelled", emoji: "✕", color: "#ef4444" },
  returned: { label: "Returned", emoji: "↩️", color: "#6b7280" },
};

const ORDER_STATUSES = Object.keys(STATUS_CONFIG);
const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: "createdAt_desc", label: "Newest first" },
  { value: "createdAt_asc", label: "Oldest first" },
  { value: "totalAmount_desc", label: "Amount high to low" },
  { value: "totalAmount_asc", label: "Amount low to high" },
  { value: "customer_asc", label: "Customer A to Z" },
  { value: "customer_desc", label: "Customer Z to A" },
];

const PAYMENT_LABELS = {
  cod: "Cash on Delivery",
  upi: "UPI",
  card: "Card",
  netbanking: "Net Banking",
};

const formatCurrency = (value = 0) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatDate = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInitials = (name = "") => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "??";
  return parts.slice(0, 2).map((part) => part[0]).join("").toUpperCase();
};

const getOrderNumber = (order) => order.orderNumber || `#${String(order._id || "").slice(-8).toUpperCase()}`;

const getOrderSearchText = (order) => [
  order.orderNumber,
  order._id,
  order.userId?.name,
  order.userId?.email,
  order.shippingAddress?.fullName,
  order.shippingAddress?.phone,
  order.shippingAddress?.city,
  order.shippingAddress?.state,
  order.trackingNumber,
  order.paymentMethod,
  ...(order.items || []).map((item) => item?.title),
].map((value) => String(value || "").toLowerCase()).join(" |");

const getOrderSummary = (order) => {
  const items = Array.isArray(order.items) ? order.items : [];
  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const firstItem = items[0]?.title || "Product";
  const itemLabel = items.length <= 1 ? firstItem : `${firstItem} +${items.length - 1} more`;
  return { itemCount, itemLabel };
};

const uniqueJoin = (values = []) => [...new Set(values.filter(Boolean))].join(", ") || "—";

const sortOrders = (orders, sortMode) => [...orders].sort((a, b) => {
  switch (sortMode) {
    case "createdAt_asc":
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    case "totalAmount_desc":
      return Number(b.totalAmount || 0) - Number(a.totalAmount || 0);
    case "totalAmount_asc":
      return Number(a.totalAmount || 0) - Number(b.totalAmount || 0);
    case "customer_asc":
      return String(a.userId?.name || "").localeCompare(String(b.userId?.name || ""));
    case "customer_desc":
      return String(b.userId?.name || "").localeCompare(String(a.userId?.name || ""));
    case "createdAt_desc":
    default:
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }
});

function StatusPill({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className="hk-status-pill" style={{ background: `${config.color}18`, color: config.color, borderColor: `${config.color}33` }}>
      <span>{config.emoji}</span>
      {config.label}
    </span>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="hk-detail-row">
      <div className="hk-detail-label">{label}</div>
      <div className="hk-detail-value">{value}</div>
    </div>
  );
}

function ConfirmModal({ order, onConfirm, onClose }) {
  if (!order) return null;

  return (
    <div className="hk-overlay" onClick={onClose}>
      <div className="hk-modal hk-modal--sm" onClick={(event) => event.stopPropagation()}>
        <div className="hk-confirm-icon">⚠️</div>
        <div className="hk-modal-title">Cancel Order</div>
        <p className="hk-confirm-msg">
          Are you sure you want to cancel order <strong>{getOrderNumber(order)}</strong> for {order.userId?.name || order.shippingAddress?.fullName || "this customer"}?
        </p>
        <div className="hk-modal-footer hk-modal-footer--center">
          <button className="hk-btn hk-btn--ghost" onClick={onClose}>Keep Order</button>
          <button className="hk-btn hk-btn--danger" onClick={onConfirm}>Yes, Cancel</button>
        </div>
      </div>
    </div>
  );
}

function OrderDetailModal({ order, onClose }) {
  if (!order) return null;

  const { itemCount, itemLabel } = getOrderSummary(order);
  const items = Array.isArray(order.items) ? order.items : [];
  const shippingAddress = order.shippingAddress || {};
  const paymentLabel = PAYMENT_LABELS[order.paymentMethod] || String(order.paymentMethod || "COD").toUpperCase();
  const artistNames = uniqueJoin(items.map((item) => item.artistId?.name || item.artistId?.fullName || item.artistId?.email));
  const productNames = uniqueJoin(items.map((item) => item.title));
  const statusHistory = Array.isArray(order.statusHistory) && order.statusHistory.length ? order.statusHistory : (Array.isArray(order.timeline) ? order.timeline : []);
  const deliveryAddress = [
    shippingAddress.address,
    [shippingAddress.city, shippingAddress.state, shippingAddress.zip].filter(Boolean).join(", "),
    shippingAddress.phone,
  ].filter(Boolean).join(" • ") || "—";


  return (
    <div className="hk-overlay" onClick={onClose}>
      <div className="hk-modal hk-modal--wide" onClick={(event) => event.stopPropagation()}>
        <button className="hk-modal-close" onClick={onClose}>×</button>

        <div className="hk-modal-hero">
          <div className="hk-modal-hero__copy">
            <div className="hk-modal-eyebrow">Order Management</div>
            <h2 className="hk-modal-title">{getOrderNumber(order)}</h2>
            <p className="hk-modal-subtitle">
              {order.userId?.name || shippingAddress.fullName || "Customer"} • {shippingAddress.city || order.userId?.city || "Unknown city"}
            </p>
          </div>
          <div className="hk-modal-hero__meta">
            <StatusPill status={order.status} />
            <div className="hk-mini-chips">
              <span className="hk-mini-chip">{itemCount} item{itemCount === 1 ? "" : "s"}</span>
              <span className="hk-mini-chip">{paymentLabel}</span>
              <span className="hk-mini-chip">{formatCurrency(order.totalAmount)}</span>
              <span className="hk-mini-chip">{order.trackingNumber || "No tracking"}</span>
            </div>
          </div>
        </div>

        <div className="hk-modal-grid">
          <div className="hk-modal-main">
            <div className="hk-card">
              <div className="hk-card-head">
                <div>
                  <div className="hk-card-title">Delivery Timeline</div>
                  <div className="hk-card-subtitle">Status history and delivery milestones</div>
                </div>
              </div>
              <OrderTimeline order={order} />
            </div>

            <div className="hk-card">
              <div className="hk-card-head">
                <div>
                  <div className="hk-card-title">Items ({itemCount})</div>
                  <div className="hk-card-subtitle">{itemLabel}</div>
                </div>
              </div>
              <div className="hk-item-list">
                {(order.items || []).map((item, index) => (
                  <div key={`${item.title}-${index}`} className="hk-item-row">
                    <div className="hk-item-main">
                      <div className="hk-item-title">{item.title}</div>
                      <div className="hk-item-meta">
                        Qty {item.quantity} • {formatCurrency(item.price)} each
                      </div>
                    </div>
                    <div className="hk-item-total">{formatCurrency(Number(item.price || 0) * Number(item.quantity || 0))}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="hk-modal-side">
            <div className="hk-card">
              <div className="hk-card-title">Monitoring Summary</div>
              <div className="hk-summary-grid">
                <DetailRow label="Subtotal" value={formatCurrency(order.subtotal)} />
                <DetailRow label="Shipping" value={order.shippingFee === 0 ? "FREE" : formatCurrency(order.shippingFee)} />
                <DetailRow label="Total" value={formatCurrency(order.totalAmount)} />
                <DetailRow label="Payment" value={paymentLabel} />
                <DetailRow label="Payment status" value={String(order.paymentStatus || "pending").toUpperCase()} />
                <DetailRow label="Artist" value={artistNames} />
                <DetailRow label="Products" value={productNames} />
                <DetailRow label="Last updated" value={formatDateTime(order.updatedAt || order.createdAt)} />
                <DetailRow label="Placed" value={formatDateTime(order.createdAt)} />
                <DetailRow label="Estimated delivery" value={formatDate(order.estimatedDelivery)} />
                <DetailRow label="Tracking" value={order.trackingNumber || "—"} />
                <DetailRow label="Delivery address" value={deliveryAddress} />
              </div>
            </div>

            <div className="hk-card">
              <div className="hk-card-title">Customer & Shipping</div>
              <div className="hk-customer-card">
                <div className="hk-customer-avatar">{getInitials(order.userId?.name || shippingAddress.fullName || "")}</div>
                <div>
                  <div className="hk-customer-name">{order.userId?.name || shippingAddress.fullName || "Customer"}</div>
                  <div className="hk-customer-sub">{order.userId?.email || "—"}</div>
                </div>
              </div>
              <div className="hk-address-block">
                <div>{shippingAddress.address || "—"}</div>
                <div>{shippingAddress.city || "—"}, {shippingAddress.state || "—"} {shippingAddress.zip || ""}</div>
                <div>{shippingAddress.phone || order.userId?.phone || "—"}</div>
              </div>
            </div>

            <div className="hk-card">
              <div className="hk-card-title">Delivery Timeline</div>
              <div className="hk-workflow-note">Read-only history of artist delivery actions and order lifecycle changes.</div>
              <div className="hk-summary-grid">
                {statusHistory.map((entry, index) => (
                  <DetailRow
                    key={`${entry.status}-${index}`}
                    label={STATUS_CONFIG[entry.status]?.label || entry.status}
                    value={`${formatDateTime(entry.timestamp)}${entry.updatedBy ? ` • ${entry.updatedBy}` : ""}${entry.notes ? ` • ${entry.notes}` : ""}`}
                  />
                ))}
              </div>
            </div>

            <div className="hk-card">
              <div className="hk-card-title">Order Notes</div>
              <div className="hk-workflow-note">Tracking and internal delivery notes are shown here for monitoring only.</div>
              <div className="hk-summary-grid">
                <DetailRow label="Tracking" value={order.trackingNumber || "—"} />
                <DetailRow label="Latest note" value={order.notes || "—"} />
                <DetailRow label="Current status" value={STATUS_CONFIG[order.status]?.label || order.status} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [sortMode, setSortMode] = useState("createdAt_desc");
  const [page, setPage] = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await adminAPI.getAdminOrders();
      setOrders(response.data?.data || []);
    } catch (error) {
      console.error("Failed to fetch orders:", error);
      toast.error("Failed to load orders");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();

    const handleRefresh = () => load(false);

    window.addEventListener("new_order_received", handleRefresh);
    window.addEventListener("order_updated", handleRefresh);

    return () => {
      window.removeEventListener("new_order_received", handleRefresh);
      window.removeEventListener("order_updated", handleRefresh);
    };
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, cityFilter, sortMode]);

  const cityOptions = useMemo(() => {
    return [
      ...new Set(
        orders
          .map((order) => order.shippingAddress?.city)
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();

    return sortOrders(
      orders.filter((order) => {
        const searchable = getOrderSearchText(order);
        const matchesSearch = !q || searchable.includes(q);
        const matchesStatus = statusFilter === "All" || order.status === statusFilter;
        const matchesCity = cityFilter === "All" || order.shippingAddress?.city === cityFilter;
        return matchesSearch && matchesStatus && matchesCity;
      }),
      sortMode
    );
  }, [orders, search, statusFilter, cityFilter, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const paginatedOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selectedOrder = useMemo(() => orders.find((order) => order._id === selectedOrderId) || null, [orders, selectedOrderId]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const stats = useMemo(() => {
    const totals = {
      total: orders.length,
      revenue: orders
        .filter((order) => order.status !== "cancelled")
        .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0),
    };

    ORDER_STATUSES.forEach((status) => {
      totals[status] = orders.filter((order) => order.status === status).length;
    });

    totals.inProgress = orders.filter((order) => ["accepted", "processing", "packed", "shipped", "out_for_delivery"].includes(order.status)).length;
    return totals;
  }, [orders]);

  const statusTabs = [
    { value: "All", label: "All", count: stats.total },
    ...ORDER_STATUSES.map((status) => ({
      value: status,
      label: STATUS_CONFIG[status].label,
      count: stats[status] || 0,
    })),
  ];

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setCityFilter("All");
    setSortMode("createdAt_desc");
  };

  return (
    <div className="hk-admin-page">
      <div className="hk-page-body">
        <div className="hk-page-header">
          <div>
            <div className="hk-breadcrumb">Dashboard / Operations</div>
            <h1 className="hk-page-title">All Orders</h1>
            <p className="hk-page-sub">Monitor every order, keep deliveries visible, and follow live updates in real time.</p>
          </div>
          <button className="hk-refresh-btn" onClick={() => load()} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh Orders"}
          </button>
        </div>

        <div className="hk-stat-grid">
          <div className="hk-stat-card hk-stat-card--rose">
            <div className="hk-stat-icon">📦</div>
            <div>
              <div className="hk-stat-value">{stats.total}</div>
              <div className="hk-stat-label">Total Orders</div>
            </div>
          </div>
          <div className="hk-stat-card hk-stat-card--gold">
            <div className="hk-stat-icon">💰</div>
            <div>
              <div className="hk-stat-value">{formatCurrency(stats.revenue)}</div>
              <div className="hk-stat-label">Revenue</div>
            </div>
          </div>
          <div className="hk-stat-card hk-stat-card--amber">
            <div className="hk-stat-icon">⏳</div>
            <div>
              <div className="hk-stat-value">{stats.pending || 0}</div>
              <div className="hk-stat-label">Pending</div>
            </div>
          </div>
          <div className="hk-stat-card hk-stat-card--blue">
            <div className="hk-stat-icon">🚚</div>
            <div>
              <div className="hk-stat-value">{stats.inProgress || 0}</div>
              <div className="hk-stat-label">In Progress</div>
            </div>
          </div>
          <div className="hk-stat-card hk-stat-card--green">
            <div className="hk-stat-icon">🎉</div>
            <div>
              <div className="hk-stat-value">{stats.delivered || 0}</div>
              <div className="hk-stat-label">Delivered</div>
            </div>
          </div>
          <div className="hk-stat-card hk-stat-card--slate">
            <div className="hk-stat-icon">✕</div>
            <div>
              <div className="hk-stat-value">{stats.cancelled || 0}</div>
              <div className="hk-stat-label">Cancelled</div>
            </div>
          </div>
        </div>

        <div className="hk-panel">
          <div className="hk-toolbar">
            <div className="hk-search-wrap">
              <span className="hk-search-icon">🔎</span>
              <input
                className="hk-search-input"
                placeholder="Search order ID, customer, email, city, tracking number, or product..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select className="hk-select" value={cityFilter} onChange={(event) => setCityFilter(event.target.value)}>
              <option value="All">All Cities</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>

            <select className="hk-select" value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            {(search || statusFilter !== "All" || cityFilter !== "All" || sortMode !== "createdAt_desc") && (
              <button className="hk-clear-btn" onClick={clearFilters}>Clear filters</button>
            )}
          </div>

          <div className="hk-status-tabs">
            {statusTabs.map((tab) => (
              <button
                key={tab.value}
                className={`hk-status-tab ${statusFilter === tab.value ? "hk-status-tab--active" : ""}`}
                onClick={() => setStatusFilter(tab.value)}
              >
                <span>{tab.value === "All" ? "All Orders" : `${STATUS_CONFIG[tab.value]?.emoji} ${tab.label}`}</span>
                <strong>{tab.count}</strong>
              </button>
            ))}
          </div>

          <div className="hk-table-wrap">
            <table className="hk-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="hk-empty-cell">Loading orders...</td>
                  </tr>
                ) : paginatedOrders.length ? (
                  paginatedOrders.map((order) => {
                    const { itemLabel, itemCount } = getOrderSummary(order);
                    const paymentLabel = PAYMENT_LABELS[order.paymentMethod] || String(order.paymentMethod || "COD").toUpperCase();
                    return (
                      <tr key={order._id}>
                        <td>
                          <div className="hk-order-cell">
                            <div className="hk-order-id">{getOrderNumber(order)}</div>
                            <div className="hk-order-sub">{order.shippingAddress?.city || "Unknown city"}</div>
                          </div>
                        </td>
                        <td>
                          <div className="hk-user-cell">
                            <div className="hk-avatar">{getInitials(order.userId?.name || order.shippingAddress?.fullName || "")}</div>
                            <div>
                              <div className="hk-user-name">{order.userId?.name || order.shippingAddress?.fullName || "Customer"}</div>
                              <div className="hk-user-sub">{order.userId?.email || order.shippingAddress?.phone || "—"}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="hk-item-summary">
                            <div className="hk-item-pill">{itemLabel}</div>
                            <div className="hk-item-sub">{itemCount} item{itemCount === 1 ? "" : "s"}</div>
                          </div>
                        </td>
                        <td>
                          <div className="hk-payment-stack">
                            <div className="hk-payment-pill">{paymentLabel}</div>
                            <div className="hk-payment-sub">{String(order.paymentStatus || "pending").toUpperCase()}</div>
                          </div>
                        </td>
                        <td>
                          <div className="hk-money">{formatCurrency(order.totalAmount)}</div>
                          <div className="hk-order-sub">{order.shippingFee === 0 ? "Free shipping" : `${formatCurrency(order.shippingFee)} shipping`}</div>
                        </td>
                        <td><StatusPill status={order.status} /></td>
                        <td>
                          <div className="hk-order-cell">
                            <div className="hk-order-id">{formatDate(order.createdAt)}</div>
                            <div className="hk-order-sub">{formatDateTime(order.createdAt)}</div>
                          </div>
                        </td>
                        <td>
                          <div className="hk-actions">
                            <button className="hk-action-btn" onClick={() => setSelectedOrderId(order._id)} title="View order">👁️</button>
                            <button className="hk-action-btn hk-action-btn--secondary" onClick={() => setSelectedOrderId(order._id)} title="Monitor delivery">📡</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="8">
                      <div className="hk-empty-state">
                        <div className="hk-empty-icon">📭</div>
                        <div className="hk-empty-title">No orders found</div>
                        <div className="hk-empty-sub">Try widening your search or clearing the filters.</div>
                        <button className="hk-btn hk-btn--ghost" onClick={clearFilters}>Reset filters</button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="hk-pagination">
            <div className="hk-page-info">
              Showing {filteredOrders.length ? (page - 1) * PAGE_SIZE + 1 : 0} - {Math.min(page * PAGE_SIZE, filteredOrders.length)} of {filteredOrders.length} orders
            </div>
            <div className="hk-page-btns">
              <button className="hk-page-btn" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>‹</button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  key={pageNumber}
                  className={`hk-page-btn ${page === pageNumber ? "hk-page-btn--active" : ""}`}
                  onClick={() => setPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              ))}
              <button className="hk-page-btn" disabled={page === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>›</button>
            </div>
          </div>
        </div>
      </div>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </div>
  );
}