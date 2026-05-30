import React, { useEffect, useState } from "react";
import { artistAPI } from "../../api";
import "../style/ArtistSettings.css";

const Toggle = ({ id, defaultChecked = false, onChange }) => {
  const [on, setOn] = useState(defaultChecked);

  useEffect(() => {
    setOn(defaultChecked);
  }, [defaultChecked]);

  return (
    <label className="toggle-switch" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={on}
        onChange={(event) => {
          setOn(event.target.checked);
          onChange?.(event.target.checked);
        }}
      />
      <span className="toggle-track" />
    </label>
  );
};

const ToggleRow = ({ label, desc, id, on }) => (
  <div className="toggle-row">
    <div className="toggle-info">
      <span className="toggle-label">{label}</span>
      <span className="toggle-desc">{desc}</span>
    </div>
    <Toggle id={id} defaultChecked={on} />
  </div>
);

export default function ArtistSettings() {
  const [activeTab, setActiveTab] = useState("notifications");
  const [artist, setArtist] = useState(null);

  useEffect(() => {
    const load = async () => {
      const response = await artistAPI.getMe();
      setArtist(response.data?.data?.artist || null);
    };

    load();
  }, []);

  const tabs = [
    { id: "notifications", label: "Notifications" },
    { id: "store", label: "Store" },
    { id: "profile", label: "Profile" },
    { id: "security", label: "Security" },
  ];

  return (
    <>
      <div className="page-header">
        <div className="page-header-text">
          <span className="page-eyebrow">Preferences</span>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Connected to your live artist profile.</p>
        </div>
      </div>

      <div className="as-layout">
        <div className="panel as-sidebar">
          <div className="as-tab-list">
            {tabs.map((tab) => (
              <button key={tab.id} className={`as-tab-btn ${activeTab === tab.id ? "active" : ""}`} onClick={() => setActiveTab(tab.id)}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          {activeTab === "notifications" && (
            <div className="as-content">
              <div className="panel">
                <div className="panel-header"><span className="panel-title">Email Notifications</span></div>
                <div className="panel-body">
                  {[
                    { label: "Product Approved", desc: "When the admin approves a product", id: "n1", on: true },
                    { label: "Product Rejected", desc: "When the admin rejects a product", id: "n2", on: true },
                    { label: "Profile Updated", desc: "When your profile save succeeds", id: "n3", on: true },
                    { label: "Low Stock Alert", desc: "When product stock drops below threshold", id: "n4", on: false },
                  ].map((item) => <ToggleRow key={item.id} {...item} />)}
                </div>
              </div>
            </div>
          )}

          {activeTab === "store" && (
            <div className="as-content">
              <div className="panel">
                <div className="panel-header"><span className="panel-title">Live Store Info</span></div>
                <div className="panel-body">
                  <div className="form-grid">
                    <div className="form-group full-width">
                      <label className="form-label">Artist Name</label>
                      <input className="form-input" value={artist?.name || "Artist"} readOnly />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" value={artist?.email || ""} readOnly />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Craft Category</label>
                      <input className="form-input" value={artist?.craftCategory || "Not set"} readOnly />
                    </div>
                    <div className="form-group full-width">
                      <label className="form-label">Bio</label>
                      <textarea className="form-input" value={artist?.bio || ""} readOnly rows={4} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "profile" && (
            <div className="as-content">
              <div className="panel">
                <div className="panel-header"><span className="panel-title">Profile Snapshot</span></div>
                <div className="panel-body">
                  <div className="ae-bank-card">
                    <div>
                      <div className="ae-bank-name">{artist?.name || "Artist"}</div>
                      <div className="ae-bank-num">{artist?.status || "active"}</div>
                    </div>
                    <span className="badge badge-success">Live</span>
                  </div>
                  <div className="ae-payout-rows">
                    {[
                      { label: "Phone", value: artist?.phone || "Not set" },
                      { label: "City", value: artist?.city || "Not set" },
                      { label: "State", value: artist?.state || "Not set" },
                      { label: "Address", value: artist?.address || "Not set" },
                    ].map((row) => (
                      <div key={row.label} className="ae-payout-row">
                        <span>{row.label}</span>
                        <span>{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="as-content">
              <div className="panel">
                <div className="panel-header"><span className="panel-title">Security</span></div>
                <div className="panel-body">
                  <div className="form-grid">
                    <div className="form-group full-width">
                      <label className="form-label">Current Password</label>
                      <input className="form-input" type="password" placeholder="••••••••" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">New Password</label>
                      <input className="form-input" type="password" placeholder="••••••••" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Confirm Password</label>
                      <input className="form-input" type="password" placeholder="••••••••" />
                    </div>
                  </div>
                  <div className="as-save-row">
                    <button className="btn btn-primary">Save Security Settings</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
