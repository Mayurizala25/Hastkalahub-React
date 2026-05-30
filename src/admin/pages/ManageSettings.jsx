import React, { useState, useEffect, useCallback } from "react";
import "../style/ManageSettings.css";

// ── Storage Helpers ──
const LS = {
  get: (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  set: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
};

const KEYS = {
  general: "hk-general-settings",
  security: "hk-security-settings",
  notifications: "hk-notification-settings",
};

const DEFAULTS = {
  general: { storeName: "HastkalaHub", email: "admin@hastkalahub.com", phone: "" },
  security: { sessionTimeout: "30", loginAlerts: true },
  notifications: { emailOrders: true, emailLowStock: true },
};

export default function ManageSettings() {
  const [activeTab, setActiveTab] = useState("general");
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);

  // ── State Management ──
  const [general, setGeneral] = useState(() => ({ ...DEFAULTS.general, ...LS.get(KEYS.general, {}) }));
  const [security, setSecurity] = useState(() => ({ ...DEFAULTS.security, ...LS.get(KEYS.security, {}) }));
  const [notifs, setNotifs] = useState(() => ({ ...DEFAULTS.notifications, ...LS.get(KEYS.notifications, {}) }));

  // ── Toast Logic ──
  const toast = useCallback((message) => {
    const id = Date.now();
    setToasts(p => [...p, { id, message }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3000);
  }, []);

  // ── Save Handlers ──
  const handleSave = (key, data) => {
    setSaving(true);
    setTimeout(() => {
      LS.set(key, data);
      setSaving(false);
      toast("Settings updated successfully!");
    }, 600);
  };

  return (
    <div className="ms-page">
      {/* Toast Notifications */}
      <div className="ms-toast-container">
        {toasts.map(t => (
          <div key={t.id} className="ms-toast">✓ {t.message}</div>
        ))}
      </div>

      <div className="ms-page-header">
        <h1 className="ms-page-title">Settings</h1>
        <p className="ms-page-sub">Manage your store basics and security</p>
      </div>

      <div className="ms-layout">
        {/* Sidebar Tabs */}
        <aside className="ms-sidebar">
          <button onClick={() => setActiveTab("general")} className={`ms-tab-btn ${activeTab === "general" ? "ms-tab-btn--active" : ""}`}>
            🏠 General
          </button>
          <button onClick={() => setActiveTab("security")} className={`ms-tab-btn ${activeTab === "security" ? "ms-tab-btn--active" : ""}`}>
            🔒 Security
          </button>
          <button onClick={() => setActiveTab("notifications")} className={`ms-tab-btn ${activeTab === "notifications" ? "ms-tab-btn--active" : ""}`}>
            🔔 Notifications
          </button>
        </aside>

        {/* Settings Panels */}
        <main className="ms-panel">
          
          {/* GENERAL */}
          {activeTab === "general" && (
            <section>
              <h3 className="ms-section-title">Store Identity</h3>
              <div className="ms-field">
                <label>Store Name</label>
                <input type="text" value={general.storeName} 
                  onChange={e => setGeneral({...general, storeName: e.target.value})} />
              </div>
              <div className="ms-field">
                <label>Support Email</label>
                <input type="email" value={general.email} 
                  onChange={e => setGeneral({...general, email: e.target.value})} />
              </div>
              <button className="ms-btn ms-btn--primary" disabled={saving} onClick={() => handleSave(KEYS.general, general)}>
                {saving ? "Saving..." : "Save General Settings"}
              </button>
            </section>
          )}

          {/* SECURITY */}
          {activeTab === "security" && (
            <section>
              <h3 className="ms-section-title">Access Security</h3>
              <div className="ms-field">
                <label>Auto-logout Inactivity (Minutes)</label>
                <select value={security.sessionTimeout} onChange={e => setSecurity({...security, sessionTimeout: e.target.value})}>
                  <option value="15">15 mins</option>
                  <option value="30">30 mins</option>
                  <option value="60">1 hour</option>
                </select>
              </div>
              <div className="ms-row-between">
                <span>Login Email Alerts</span>
                <input type="checkbox" checked={security.loginAlerts} 
                  onChange={e => setSecurity({...security, loginAlerts: e.target.checked})} />
              </div>
              <button className="ms-btn ms-btn--primary" onClick={() => handleSave(KEYS.security, security)}>
                Save Security
              </button>
            </section>
          )}

          {/* NOTIFICATIONS */}
          {activeTab === "notifications" && (
            <section>
              <h3 className="ms-section-title">Email Preferences</h3>
              <div className="ms-row-between">
                <label>Notify on New Orders</label>
                <input type="checkbox" checked={notifs.emailOrders} 
                  onChange={e => setNotifs({...notifs, emailOrders: e.target.checked})} />
              </div>
              <div className="ms-row-between">
                <label>Notify on Low Stock</label>
                <input type="checkbox" checked={notifs.emailLowStock} 
                  onChange={e => setNotifs({...notifs, emailLowStock: e.target.checked})} />
              </div>
              <button className="ms-btn ms-btn--primary" onClick={() => handleSave(KEYS.notifications, notifs)}>
                Save Preferences
              </button>
            </section>
          )}

        </main>
      </div>
    </div>
  );
}