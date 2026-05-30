import React, { useEffect, useMemo, useState } from "react";
import { artistAPI } from "../../api";
import "../style/ArtistProfile.css";

const emptyProfile = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  bio: "",
  craftCategory: "",
  profileImage: "",
  instagram: "",
  website: "",
  whatsapp: "",
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "A";

export default function ArtistProfile() {
  const [profile, setProfile] = useState(emptyProfile);
  const [form, setForm] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [totalProducts, setTotalProducts] = useState(0);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await artistAPI.getMe();
        const artist = response.data?.data?.artist || {};
        const nextProfile = {
          name: artist.name || "",
          email: artist.email || "",
          phone: artist.phone || artist.contactInfo?.phone || "",
          address: artist.address || "",
          city: artist.city || "",
          state: artist.state || "",
          bio: artist.bio || "",
          craftCategory: artist.craftCategory || "",
          profileImage: artist.profileImage || "",
          instagram: artist.socialLinks?.instagram || "",
          website: artist.socialLinks?.website || "",
          whatsapp: artist.contactInfo?.whatsapp || artist.phone || "",
        };

        setProfile(nextProfile);
        setForm(nextProfile);
        setTotalProducts(Number(response.data?.data?.stats?.totalProducts || 0));
      } catch (loadError) {
        setError(loadError.response?.data?.message || "Unable to load artist profile.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const initials = useMemo(() => getInitials(profile.name), [profile.name]);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        bio: form.bio,
        craftCategory: form.craftCategory,
        profileImage: form.profileImage,
        socialLinks: {
          instagram: form.instagram,
          website: form.website,
        },
        contactInfo: {
          phone: form.phone,
          email: form.email,
          whatsapp: form.whatsapp,
        },
        phone: form.phone,
        address: form.address,
        city: form.city,
        state: form.state,
      };

      const response = await artistAPI.updateProfile(payload);
      const updated = response.data?.data || {};
      const nextProfile = {
        name: updated.name || form.name,
        email: updated.email || form.email,
        phone: updated.phone || form.phone,
        address: updated.address || form.address,
        city: updated.city || form.city,
        state: updated.state || form.state,
        bio: updated.bio || form.bio,
        craftCategory: updated.craftCategory || form.craftCategory,
        profileImage: updated.profileImage || form.profileImage,
        instagram: updated.socialLinks?.instagram || form.instagram,
        website: updated.socialLinks?.website || form.website,
        whatsapp: updated.contactInfo?.whatsapp || form.whatsapp,
      };

      setProfile(nextProfile);
      setForm(nextProfile);
      setEditing(false);
      setMessage("Profile updated successfully.");
      window.dispatchEvent(new Event("artistDataUpdate"));
    } catch (saveError) {
      setError(saveError.response?.data?.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const discardChanges = () => {
    setForm(profile);
    setEditing(false);
    setError("");
  };

  const Field = ({ label, fieldKey, type = "text", span = false }) => (
    <div className={`ap-field ${span ? "ap-field--full" : ""}`}>
      <label className="ap-label">{label}</label>
      {type === "textarea" ? (
        <textarea
          className={`ap-input ap-textarea ${!editing ? "ap-input--readonly" : ""}`}
          value={form[fieldKey]}
          disabled={!editing}
          onChange={(e) => setForm((current) => ({ ...current, [fieldKey]: e.target.value }))}
          rows={4}
        />
      ) : (
        <input
          className={`ap-input ${!editing ? "ap-input--readonly" : ""}`}
          type={type}
          value={form[fieldKey]}
          disabled={!editing}
          onChange={(e) => setForm((current) => ({ ...current, [fieldKey]: e.target.value }))}
        />
      )}
    </div>
  );

  return (
    <div className="ap-wrapper">
      <div className="ap-page-header">
        <div>
          <span className="ap-eyebrow">Account</span>
          <h1 className="ap-title">Artist Profile</h1>
          <p className="ap-subtitle">Managed directly from your MongoDB artist record.</p>
        </div>
        <div className="ap-header-actions">
          {editing ? (
            <>
              <button className="ap-btn ap-btn--outline" onClick={discardChanges} disabled={saving}>
                Discard
              </button>
              <button className="ap-btn ap-btn--primary" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </>
          ) : (
            <button className="ap-btn ap-btn--outline" onClick={() => setEditing(true)}>
              Edit Profile
            </button>
          )}
        </div>
      </div>

      {message && <div className="ap-save-msg">✓ {message}</div>}
      {error && <div className="ap-save-msg" style={{ background: "#fff0f0", color: "#b42318" }}>✕ {error}</div>}

      <div className="ap-grid">
        <div className="ap-left">
          <div className="ap-card">
            <div className="ap-card-body ap-card-body--center">
              <div className="ap-avatar">
                {profile.profileImage ? <img src={profile.profileImage} alt={profile.name} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} /> : initials}
              </div>
              <h3 className="ap-name">{loading ? "Loading..." : profile.name || "—"}</h3>
              <p className="ap-location">
                {[profile.city, profile.state].filter(Boolean).join(", ") || "Location not set"}
              </p>
              <div className="ap-verified-badge">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Artist
              </div>

              <div className="ap-stats">
                <div className="ap-stat">
                  <span className="ap-stat-val">{loading ? "..." : totalProducts}</span>
                  <span className="ap-stat-lbl">Products</span>
                </div>
                <div className="ap-stat">
                  <span className="ap-stat-val">{profile.craftCategory ? "1" : "—"}</span>
                  <span className="ap-stat-lbl">Crafts</span>
                </div>
                <div className="ap-stat">
                  <span className="ap-stat-val">{profile.bio ? "✓" : "—"}</span>
                  <span className="ap-stat-lbl">Bio</span>
                </div>
              </div>
            </div>
          </div>

          <div className="ap-card">
            <div className="ap-card-header">Craft Specialities</div>
            <div className="ap-card-body">
              {profile.craftCategory ? (
                <div className="ap-tags">
                  <span className="ap-tag">{profile.craftCategory}</span>
                </div>
              ) : (
                <p className="ap-empty">No craft set yet.</p>
              )}
              <div className="ap-meta-rows">
                <div className="ap-meta-row">
                  <span>Phone</span>
                  <span>{profile.phone || "—"}</span>
                </div>
                <div className="ap-meta-row">
                  <span>WhatsApp</span>
                  <span>{profile.whatsapp || "—"}</span>
                </div>
                <div className="ap-meta-row">
                  <span>Instagram</span>
                  <span>{profile.instagram || "—"}</span>
                </div>
                <div className="ap-meta-row">
                  <span>Website</span>
                  <span>{profile.website || "—"}</span>
                </div>
              </div>
            </div>
          </div>

          {profile.email && (
            <div className="ap-email-badge">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              {profile.email}
            </div>
          )}
        </div>

        <div className="ap-right">
          <div className="ap-card">
            <div className="ap-card-header">Profile Information</div>
            <div className="ap-card-body">
              <div className="ap-form-grid">
                <Field label="Phone" fieldKey="phone" type="tel" />
                <Field label="City" fieldKey="city" />
                <Field label="State" fieldKey="state" />
                <Field label="Craft Category" fieldKey="craftCategory" />
                <Field label="Profile Image URL" fieldKey="profileImage" span />
                <Field label="Instagram" fieldKey="instagram" span />
                <Field label="Website" fieldKey="website" span />
                <Field label="WhatsApp" fieldKey="whatsapp" span />
                <Field label="Address" fieldKey="address" span />
                <Field label="Bio" fieldKey="bio" type="textarea" span />
              </div>
            </div>
          </div>

          {editing && (
            <div className="ap-bottom-bar">
              <button className="ap-btn ap-btn--outline" onClick={discardChanges} disabled={saving}>
                Discard Changes
              </button>
              <button className="ap-btn ap-btn--primary" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
