import React, { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { artistAPI, clearAuthStorage, getAuthSession, isTokenExpired } from "../../api";
import "../style/artistLayout.css";

const NAV_ITEMS = [
  { to: "/artist/dashboard", label: "Dashboard" },
  { to: "/artist/products", label: "Manage Products" },
  { to: "/artist/orders", label: "Store Activity" },
  { to: "/artist/profile", label: "Profile" },
  { to: "/artist/settings", label: "Settings" },
  { to: "/artist/earnings", label: "Earnings" },
  // { to: "/artist/messages", label: "Messages" },
];

const PAGE_LABELS = {
  "/artist/dashboard": "Dashboard",
  "/artist/products": "Manage Products",
  "/artist/orders": "Store Activity",
  "/artist/profile": "Profile",
  "/artist/settings": "Settings",
  "/artist/earnings": "Earnings",
  // "/artist/messages": "Messages",
};

const DEFAULT_SESSION = {
  name: "Artist",
  email: "",
  role: "artist",
  craftCategory: "",
  status: "active",
};

const getInitials = (name = "") =>
  name.trim().split(/\s+/).map((word) => word[0]).join("").toUpperCase().slice(0, 2) || "A";

const readFallbackSession = () => {
  try {
    const session = getAuthSession();
    if (session.token && !isTokenExpired(session.token) && session.user) {
      return {
        name: session.user.name || DEFAULT_SESSION.name,
        email: session.user.email || DEFAULT_SESSION.email,
        role: session.user.role || DEFAULT_SESSION.role,
        craftCategory: session.user.craftCategory || DEFAULT_SESSION.craftCategory,
        status: session.user.status || DEFAULT_SESSION.status,
      };
    }
  } catch {
    // ignore and fall back to storage below
  }

  return {
    name: sessionStorage.getItem("userName") || DEFAULT_SESSION.name,
    email: sessionStorage.getItem("userEmail") || DEFAULT_SESSION.email,
    role: sessionStorage.getItem("userRole") || DEFAULT_SESSION.role,
    craftCategory: "",
    status: "active",
  };
};

export default function ArtistLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const notifRef = useRef(null);
  const avatarRef = useRef(null);

  const [artist, setArtist] = useState(readFallbackSession);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadArtist = async () => {
      try {
        const response = await artistAPI.getMe();
        const artistData = response.data?.data?.artist || {};
        setArtist({
          name: artistData.name || DEFAULT_SESSION.name,
          email: artistData.email || DEFAULT_SESSION.email,
          role: artistData.role || DEFAULT_SESSION.role,
          craftCategory: artistData.craftCategory || "",
          status: artistData.status || DEFAULT_SESSION.status,
        });
        setNotifications((response.data?.data?.recentProducts || []).slice(0, 5).map((product, index) => ({
          id: product._id || index,
          text: `${product.title} · ${product.approvalStatus}`,
          time: product.createdAt ? new Date(product.createdAt).toLocaleDateString("en-IN") : "Recent",
          read: product.approvalStatus === "approved",
        })));
      } catch {
        setArtist(readFallbackSession());
      } finally {
        setLoading(false);
      }
    };

    loadArtist();
  }, []);

  useEffect(() => {
    const handler = (event) => {
      if (event.type === "artistDataUpdate") {
        setArtist(readFallbackSession());
      }
    };

    window.addEventListener("artistDataUpdate", handler);
    return () => window.removeEventListener("artistDataUpdate", handler);
  }, []);

  const initials = useMemo(() => getInitials(artist.name), [artist.name]);
  const firstName = useMemo(() => artist.name.trim().split(" ")[0] || "Artist", [artist.name]);
  const pageLabel = PAGE_LABELS[location.pathname] || "Artist Panel";
  const unreadCount = useMemo(() => notifications.filter((item) => !item.read).length, [notifications]);

  useEffect(() => {
    const handler = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
      if (avatarRef.current && !avatarRef.current.contains(event.target)) setAvatarOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/artist-login", { replace: true });
  };

  return (
    <div className="artist-shell">
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`artist-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <svg viewBox="0 0 36 36" fill="none">
              <circle cx="18" cy="18" r="17" stroke="var(--accent)" strokeWidth="1.5" />
              <path d="M11 25 C11 17 18 11 25 11 C25 19 18 25 11 25Z" fill="var(--accent)" opacity="0.85" />
              <circle cx="18" cy="18" r="3" fill="var(--sidebar-bg)" />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">HastKala</span>
            <span className="brand-sub">Hub</span>
          </div>
          <button className="sidebar-close-btn" onClick={() => setSidebarOpen(false)}>✕</button>
        </div>

        <div className="sidebar-artist-chip">
          <div className="chip-avatar">{initials}</div>
          <div className="chip-info">
            <span className="chip-name">{artist.name}</span>
            <span className="chip-role">{artist.role}</span>
          </div>
          <div className="chip-badge">✦</div>
        </div>

        <nav className="sidebar-nav">
          <span className="nav-section-label">Main Menu</span>
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <span className="nav-label">{item.label}</span>
              <span className="nav-arrow">›</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {artist.email && (
            <div className="sidebar-email-row">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              <span className="sidebar-email">{artist.email}</span>
            </div>
          )}
          <button className="logout-btn" onClick={handleLogout}>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="artist-main">
        <header className="artist-header">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)}>
              <span /><span /><span />
            </button>
            <div className="header-breadcrumb">
              <span className="breadcrumb-root">HastKalaHub</span>
              <span className="breadcrumb-sep">›</span>
              <span className="breadcrumb-current">{pageLabel}</span>
            </div>
          </div>

          <div className="header-right">
            <span className="header-welcome">Hello, <strong>{firstName}</strong></span>

            <div className="header-dropdown-wrap" ref={notifRef}>
              <button className="header-icon-btn" title="Notifications" onClick={() => { setNotifOpen(!notifOpen); setAvatarOpen(false); }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="20" height="20">
                  <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 01-3.46 0" />
                </svg>
                {unreadCount > 0 && <span className="notif-dot">{unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="dropdown-panel notif-panel">
                  <div className="dropdown-header">
                    <span className="dropdown-title">Recent Products</span>
                  </div>
                  <div className="notif-list">
                    {notifications.map((item) => (
                      <div key={item.id} className={`notif-item ${!item.read ? "notif-unread" : ""}`}>
                        <span className="notif-text">{item.text}</span>
                        <span className="notif-time">{item.time}</span>
                      </div>
                    ))}
                    {!loading && notifications.length === 0 && <div className="notif-item">No recent products yet.</div>}
                  </div>
                </div>
              )}
            </div>

            <div className="header-dropdown-wrap" ref={avatarRef}>
              <div className="header-avatar" title={artist.name} onClick={() => { setAvatarOpen(!avatarOpen); setNotifOpen(false); }}>
                {initials}
              </div>

              {avatarOpen && (
                <div className="dropdown-panel avatar-panel">
                  <div className="avatar-panel-top">
                    <div className="avatar-panel-avatar">{initials}</div>
                    <div>
                      <div className="avatar-panel-name">{artist.name}</div>
                      <div className="avatar-panel-email">{artist.email || "—"}</div>
                      <span className="avatar-panel-role">{artist.role}</span>
                    </div>
                  </div>
                  <div className="avatar-panel-links">
                    {[
                      { label: "👤  My Profile", to: "/artist/profile" },
                      { label: "📦  My Products", to: "/artist/products" },
                      { label: "📊  Dashboard", to: "/artist/dashboard" },
                    ].map((item) => (
                      <button key={item.to} className="avatar-panel-link" onClick={() => { navigate(item.to); setAvatarOpen(false); }}>
                        {item.label}
                        <span className="avatar-link-arrow">›</span>
                      </button>
                    ))}
                  </div>
                  <div className="avatar-panel-footer">
                    <button className="avatar-logout-btn" onClick={handleLogout}>Sign Out</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="artist-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
