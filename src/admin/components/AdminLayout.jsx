// ─────────────────────────────────────────────────────────────────────────────
//  AdminLayout.jsx  –  HastKalaHub Admin Shell
//  Features: auth guard · dynamic theme sync · collapsible sidebar · 
//            active nav · user dropdown · notification bell
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useRef } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { clearAuthStorage, getAuthSession, isTokenExpired } from "../../api";
import "../style/adminLayout.css";

// ── Navigation items ──────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { to: "/admin/admindashboard", icon: "▦",  label: "Dashboard"  },
  { to: "/admin/users",          icon: "◉",  label: "Users"      },
  { to: "/admin/artists",        icon: "◈",  label: "Artists"    },
  { to: "/admin/categories",     icon: "📁", label: "Categories" }, // Added based on your file list
  { to: "/admin/products",       icon: "▣",  label: "Products"   },
  { to: "/admin/orders",         icon: "◎",  label: "Orders"     },
  { to: "/admin/settings",       icon: "◌",  label: "Settings"   },
];

const NOTIFICATIONS = [
  { id: 1, text: "New artist registration pending",    time: "2m ago",  unread: true  },
  { id: 2, text: "Order #1042 marked as delivered",   time: "14m ago", unread: true  },
  { id: 3, text: "Product stock low: Madhubani Print", time: "1h ago",  unread: false },
];

const formatRelativeTime = (date) => {
  const diffMinutes = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
};

const AdminLayout = () => {
  const navigate  = useNavigate();
  const location  = useLocation();

  // ── State ───────────────────────────────────────────────────────────────────
  const [sidebarOpen,   setSidebarOpen]   = useState(true);
  const [mobileOpen,    setMobileOpen]    = useState(false);
  const [showNotifs,    setShowNotifs]    = useState(false);
  const [showDropdown,  setShowDropdown]  = useState(false);
  const [notifList,     setNotifList]     = useState(NOTIFICATIONS);

  const notifRef    = useRef(null);
  const dropdownRef = useRef(null);

  // ── 🎨 Theme Sync Logic ─────────────────────────────────────────────────────
  // This ensures that when you change settings in ManageSettings, they reflect here
  useEffect(() => {
    const raw = localStorage.getItem("hk-appearance-settings");
    const appearance = raw && raw !== "undefined" ? JSON.parse(raw) : {};
    if (appearance && appearance.theme) {
      const root = document.documentElement;
      
      // Apply Light/Dark Mode
      root.setAttribute("data-theme", appearance.theme);
      
      // Apply Accent Colors
      if (appearance.accentColor) {
        root.style.setProperty("--hk-accent", appearance.accentColor);
        // Utility function to shade color could be added here, or keep it simple:
        root.style.setProperty("--al-active-bg", appearance.accentColor + "20"); // 20 opacity
      }

      // Apply Layout Density
      const pad = appearance.density === "compact" ? "12px" : appearance.density === "spacious" ? "28px" : "20px";
      root.style.setProperty("--al-content-padding", pad);
    }
  }, [location.pathname]); // Re-check on navigation

  // ── Auth guard ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const { token, user } = getAuthSession();
    if (!token || isTokenExpired(token) || user?.role !== "admin") {
      clearAuthStorage();
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // ── Interaction Handlers ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current    && !notifRef.current.contains(e.target))    setShowNotifs(false);
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowDropdown(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const getPageTitle = () => {
    const seg = location.pathname.split("/").pop();
    if (!seg || seg === "admin" || seg === "admindashboard") return "Dashboard";
    return seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
  };

  const unreadCount = notifList.filter(n => n.unread).length;
  const markAllRead = () => setNotifList(prev => prev.map(n => ({ ...n, unread: false })));
  const markOneRead = (id) => {
    setNotifList((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  };
  const createNotificationFast = () => {
    const now = new Date();
    const newNotif = {
      id: Date.now(),
      text: `Quick alert created at ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`,
      time: formatRelativeTime(now),
      unread: true,
    };
    setNotifList((prev) => [newNotif, ...prev].slice(0, 8));
    setShowNotifs(true);
    setShowDropdown(false);
  };

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  const session = getAuthSession();
  const adminData = session.user || JSON.parse(localStorage.getItem("adminData") || "{}");
  const adminName = adminData?.name || "Admin";
  const adminEmail = adminData?.email || "admin@hastkalahub.com";
  const initials  = adminName.charAt(0).toUpperCase();

  return (
    <div className="al-root">
      {mobileOpen && <div className="al-backdrop" onClick={() => setMobileOpen(false)} />}

      {/* ── SIDEBAR ── */}
      <aside className={`al-sidebar ${sidebarOpen ? "expanded" : "collapsed"} ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="al-brand">
          <span className="al-brand-icon">◈</span>
          {sidebarOpen && <span className="al-brand-name">HastKalaHub</span>}
        </div>

        {sidebarOpen && <p className="al-nav-label">Main Menu</p>}

        <nav className="al-nav">
          {NAV_ITEMS.map(({ to, icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `al-nav-link ${isActive ? "active" : ""}`}
              title={!sidebarOpen ? label : ""}
            >
              <span className="al-nav-icon">{icon}</span>
              {sidebarOpen && <span className="al-nav-text">{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div style={{ flex: 1 }} />

        {sidebarOpen && (
          <div className="al-sidebar-card">
            <p className="al-sidebar-card-name">{adminName}</p>
            <p className="al-sidebar-card-role">Administrator</p>
          </div>
        )}

        <button className="al-logout" onClick={handleLogout} title="Logout">
          <span className="al-nav-icon">⏻</span>
          {sidebarOpen && <span>Logout</span>}
        </button>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <div className="al-main">
        <header className="al-header">
          <div className="al-header-left">
            <button className="al-menu-btn desktop-only" onClick={() => setSidebarOpen(v => !v)}>
              {sidebarOpen ? "«" : "»"}
            </button>
            <button className="al-menu-btn mobile-only" onClick={() => setMobileOpen(v => !v)}>
              ☰
            </button>
            <div>
              <p className="al-breadcrumb">Admin / {getPageTitle()}</p>
              <h2 className="al-page-title">{getPageTitle()}</h2>
            </div>
          </div>

          <div className="al-header-right">
            {/* Notifications */}
            <div className="al-notif-wrap" ref={notifRef}>
              <button className="al-icon-btn" onClick={() => { setShowNotifs(v => !v); setShowDropdown(false); }}>
                🔔 {unreadCount > 0 && <span className="al-badge">{unreadCount}</span>}
              </button>

              {showNotifs && (
                <div className="al-dropdown al-notif-panel">
                  <div className="al-dropdown-header">
                    <span>Notifications</span>
                    <div className="al-notif-actions">
                      <button className="al-text-btn" onClick={createNotificationFast}>+ New</button>
                      {unreadCount > 0 && <button className="al-text-btn" onClick={markAllRead}>Clear</button>}
                    </div>
                  </div>
                  {notifList.map(n => (
                    <div key={n.id} className={`al-notif-item ${n.unread ? "unread" : ""}`} onClick={() => markOneRead(n.id)}>
                      <div className="al-notif-content">
                        <p className="al-notif-text">{n.text}</p>
                        <p className="al-notif-time">{n.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="al-user-wrap" ref={dropdownRef}>
              <button className="al-avatar-btn" onClick={() => { setShowDropdown(v => !v); setShowNotifs(false); }}>
                <div className="al-avatar">{initials}</div>
                <div className="al-user-info desktop-only">
                  <span className="al-user-name">{adminName}</span>
                </div>
                <span className="al-chevron desktop-only">▾</span>
              </button>

              {showDropdown && (
                <div className="al-dropdown al-user-panel">
                  <div className="al-dropdown-header">
                    <span>{adminName}</span>
                    <small>{adminEmail}</small>
                  </div>
                  <NavLink to="/admin/settings" className="al-menu-item" onClick={() => setShowDropdown(false)}>Settings</NavLink>
                  <div className="al-dropdown-divider" />
                  <button className="al-menu-item danger" onClick={handleLogout}>Logout</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="al-content" style={{ padding: "var(--al-content-padding, 20px)" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;