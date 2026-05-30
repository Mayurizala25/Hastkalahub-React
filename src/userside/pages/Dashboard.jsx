import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authAPI, clearAuthStorage } from "../../api";
import "../styles/Dashboard.css";

function Dashboard() {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    gender: "",
    address: "",
    city: "",
    state: "",
    zip: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await authAPI.getProfile();
        const profile = res.data?.data;
        setUser(profile);
        setForm({
          name: profile?.name || "",
          phone: profile?.phone || "",
          gender: profile?.gender || "",
          address: profile?.address || "",
          city: profile?.city || "",
          state: profile?.state || "",
          zip: profile?.zip || "",
        });
      } catch (err) {
        setError(err.response?.data?.message || t("dashboard.loadError", "Unable to load profile"));
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [t]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue = name === "phone" || name === "zip" ? value.replace(/\D/g, "") : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    if (message) setMessage("");
    if (error) setError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const res = await authAPI.updateProfile(form);
      setUser(res.data?.data);
      setMessage(t("dashboard.updateSuccess", "Profile updated successfully"));
    } catch (err) {
      setError(err.response?.data?.message || t("dashboard.updateFailed", "Failed to update profile"));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // no-op: still clear local session
    }

    clearAuthStorage();
    window.dispatchEvent(new Event("storage"));
    navigate("/login", { replace: true, state: { from: "/dashboard" } });
  };

  if (loading) {
    return (
      <section className="user-dashboard">
        <div className="dashboard-card">{t("dashboard.loading", "Loading dashboard...")}</div>
      </section>
    );
  }

  return (
    <section className="user-dashboard">
      <div className="dashboard-card">
        <div className="dashboard-head">
          <div>
            <h1>{t("dashboard.welcome", "Welcome")}, {user?.name || t("dashboard.user", "User")}</h1>
            <p>{t("dashboard.subtitle", "Manage your profile and account settings.")}</p>
          </div>
          <button className="logout-btn" onClick={handleLogout}>{t("dashboard.logout", "Logout")}</button>
        </div>

        {error && <div className="dash-alert dash-error">{error}</div>}
        {message && <div className="dash-alert dash-success">{message}</div>}

        <form className="dash-form" onSubmit={handleSave}>
          <div className="dash-section">
            <div className="dash-grid-2">
              <label className="dash-field">
                <span>{t("dashboard.fullName", "Full Name")}</span>
                <input name="name" value={form.name} onChange={handleChange} required />
              </label>
              <label className="dash-field">
                <span>{t("dashboard.email", "Email")}</span>
                <input value={user?.email || ""} disabled />
              </label>
            </div>
          </div>

          <div className="dash-section">
            <div className="dash-grid-2">
              <label className="dash-field">
                <span>{t("dashboard.phone", "Phone")}</span>
                <input name="phone" value={form.phone} onChange={handleChange} />
              </label>
              <label className="dash-field">
                <span>{t("dashboard.selectGender", "Select Gender")}</span>
                <select name="gender" value={form.gender} onChange={handleChange}>
                  <option value="">{t("dashboard.selectGender", "Select Gender")}</option>
                  <option value="male">{t("dashboard.male", "Male")}</option>
                  <option value="female">{t("dashboard.female", "Female")}</option>
                  <option value="other">{t("dashboard.other", "Other")}</option>
                </select>
              </label>
            </div>
          </div>

          <div className="dash-section">
            <label className="dash-field">
              <span>{t("dashboard.address", "Address")}</span>
              <input name="address" value={form.address} onChange={handleChange} />
            </label>
          </div>

          <div className="dash-section">
            <div className="dash-grid-3">
              <label className="dash-field">
                <span>{t("dashboard.city", "City")}</span>
                <input name="city" value={form.city} onChange={handleChange} />
              </label>
              <label className="dash-field">
                <span>{t("dashboard.state", "State")}</span>
                <input name="state" value={form.state} onChange={handleChange} />
              </label>
              <label className="dash-field">
                <span>{t("dashboard.zip", "Zip")}</span>
                <input name="zip" value={form.zip} onChange={handleChange} />
              </label>
            </div>
          </div>

          <div className="dash-actions">
            <button className="save-btn" disabled={saving}>
              {saving ? t("dashboard.saving", "Saving...") : t("dashboard.save", "Save Changes")}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default Dashboard;
