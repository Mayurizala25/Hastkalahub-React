import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { artistAPI } from "../../api";
import "../style/ArtistDashboard.css";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "A";

export default function ArtistDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [recentProducts, setRecentProducts] = useState([]);
  const [error, setError] = useState("");
  const [totalProducts, setTotalProducts] = useState(0);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await artistAPI.getMe();
        const artistData = response.data?.data || {};
        setProfile(artistData.artist || null);
        setRecentProducts(artistData.recentProducts || []);
        setTotalProducts(Number(artistData.stats?.totalProducts || 0));
      } catch (loadError) {
        setError(loadError.response?.data?.message || "Unable to load artist dashboard.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const firstName = useMemo(() => profile?.name?.split(" ")[0] || "Artist", [profile?.name]);
  const initials = useMemo(() => getInitials(profile?.name || firstName), [profile?.name, firstName]);

  return (
    <>
      <div className="page-header">
        <div className="page-header-text">
          <span className="page-eyebrow">Artist Panel</span>
          <h1 className="page-title">Welcome back, {firstName}</h1>
          <p className="page-subtitle">Live store data from MongoDB, with your profile and product activity.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate("/artist/products")}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Product
        </button>
      </div>

      {error && <div className="ap-save-msg" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="stats-grid">
        <div className="stat-card card-green">
          <div className="stat-icon">🎁</div>
          <div className="stat-label">Total Products</div>
          <div className="stat-value">{loading ? "..." : totalProducts}</div>
          <div className="stat-trend trend-up">Live from /artist/me</div>
        </div>
        <div className="stat-card card-orange">
          <div className="stat-icon">🧵</div>
          <div className="stat-label">Craft Category</div>
          <div className="stat-value">{loading ? "..." : profile?.craftCategory || "—"}</div>
          <div className="stat-trend trend-up">Stored in MongoDB</div>
        </div>
        <div className="stat-card card-teal">
          <div className="stat-icon">📍</div>
          <div className="stat-label">Location</div>
          <div className="stat-value">{loading ? "..." : [profile?.city, profile?.state].filter(Boolean).join(", ") || "—"}</div>
          <div className="stat-trend trend-up">Artist profile</div>
        </div>
        <div className="stat-card card-red">
          <div className="stat-icon">🖼️</div>
          <div className="stat-label">Profile Image</div>
          <div className="stat-value">{loading ? "..." : profile?.profileImage ? "Set" : "Not set"}</div>
          <div className="stat-trend trend-up">Instantly visible</div>
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: 24 }}>
        <div className="panel ad-chart-panel">
          <div className="panel-header">
            <span className="panel-title">Artist Profile</span>
            <button className="btn btn-outline ad-view-all-btn" onClick={() => navigate("/artist/profile")}>
              Edit Profile →
            </button>
          </div>
          <div className="panel-body" style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            <div className="ap-avatar" style={{ width: 72, height: 72, flexShrink: 0 }}>
              {profile?.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={profile.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }}
                />
              ) : (
                initials
              )}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>{profile?.name || "Artist"}</div>
              <div style={{ color: "var(--muted)", marginBottom: 8 }}>{profile?.email || "—"}</div>
              <div style={{ marginBottom: 10, lineHeight: 1.6 }}>
                {profile?.bio || "Add a short bio to describe your craft and approach."}
              </div>
              <div className="ap-tags">
                {profile?.craftCategory ? (
                  <span className="ap-tag">{profile.craftCategory}</span>
                ) : (
                  <span className="ap-tag">No craft set</span>
                )}
                {profile?.status && <span className="ap-tag">{profile.status}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Quick Actions</span>
          </div>
          <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { label: "📦  Add New Product", desc: "Create a new craft listing", to: "/artist/products" },
              { label: "👤  Update Profile", desc: "Refresh your artist details", to: "/artist/profile" },
              { label: "🛍️  View Orders", desc: "Check incoming orders", to: "/artist/orders" },
            ].map((item) => (
              <button key={item.label} className="quick-action-btn" onClick={() => navigate(item.to)}>
                <span style={{ flex: 1 }}>
                  <span className="quick-action-label">{item.label}</span>
                  <span className="quick-action-desc">{item.desc}</span>
                </span>
                <span className="quick-action-arrow">›</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="panel ad-full-col">
        <div className="panel-header">
          <span className="panel-title">Recent Products</span>
          <button className="btn btn-outline ad-view-all-btn" onClick={() => navigate("/artist/products")}>
            View All →
          </button>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th>Approval</th>
              </tr>
            </thead>
            <tbody>
              {recentProducts.map((product) => (
                <tr key={product._id}>
                  <td>{product.title}</td>
                  <td>{product.categoryId?.name || "—"}</td>
                  <td className="ad-amount">₹{Number(product.price || 0).toLocaleString()}</td>
                  <td>{product.isActive ? "Active" : "Inactive"}</td>
                  <td><span className="badge badge-warning">{product.approvalStatus}</span></td>
                </tr>
              ))}
              {!recentProducts.length && (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>No products yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
