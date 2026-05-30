import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authAPI, clearAuthStorage } from "../../api";
import "../styles/ChangePassword.css";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    // CLEAR ERROR on typing
    setError("");
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Destructure from form - this is the KEY FIX
    const { currentPassword, newPassword, confirmPassword } = form;

    console.log("FORM DATA:", form);

    // Validation
    if (!currentPassword || !currentPassword.trim()) {
      setError("Current password is required");
      return;
    }

    if (!newPassword || !newPassword.trim()) {
      setError("New password is required");
      return;
    }

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }

    if (!confirmPassword || !confirmPassword.trim()) {
      setError("Confirm password is required");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match");
      return;
    }

    if (newPassword === currentPassword) {
      setError("New password must be different from current password");
      return;
    }

    // All validations passed - call API
    setLoading(true);

    try {
      const response = await authAPI.changePassword({
        currentPassword,
        newPassword,
      });

      setSuccess(response.data?.message || "Password changed successfully!");
      
      // Clear form
      setForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      // Redirect to login after 2 seconds
      setTimeout(() => {
        clearAuthStorage();
        window.dispatchEvent(new Event("storage"));
        navigate("/login", { replace: true });
      }, 2000);
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        (err.response?.status === 401 ? "Session expired. Please log in again." : "Failed to change password.");
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="change-password-page">
      <div className="container">
        <div className="change-password-card">
          <button
            className="back-btn"
            onClick={() => navigate("/account?tab=settings")}
            title="Go back"
          >
            ← Back
          </button>

          <h1>Change Password</h1>
          <p className="subtitle">Keep your account secure by changing your password regularly</p>

          {error && (
            <div className="message message-error">
              ! {error}
            </div>
          )}

          {success && (
            <div className="message message-success">
              ✓ {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="change-password-form">
            {/* Current Password */}
            <div className="form-group">
              <label>Current Password</label>
              <div className="password-input-wrap">
                <input
                  type={showPassword.current ? "text" : "password"}
                  name="currentPassword"
                  value={form.currentPassword}
                  onChange={handleChange}
                  placeholder="Enter your current password"
                  autoComplete="current-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => togglePasswordVisibility("current")}
                  disabled={loading}
                >
                  {showPassword.current ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="form-group">
              <label>New Password</label>
              <div className="password-input-wrap">
                <input
                  type={showPassword.new ? "text" : "password"}
                  name="newPassword"
                  value={form.newPassword}
                  onChange={handleChange}
                  placeholder="Enter new password (min 6 characters)"
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => togglePasswordVisibility("new")}
                  disabled={loading}
                >
                  {showPassword.new ? "🙈" : "👁️"}
                </button>
              </div>
              {form.newPassword && (
                <small className="password-hint">
                  {form.newPassword.length < 6
                    ? `${6 - form.newPassword.length} more characters needed`
                    : "✓ Password length OK"}
                </small>
              )}
            </div>

            {/* Confirm Password */}
            <div className="form-group">
              <label>Confirm New Password</label>
              <div className="password-input-wrap">
                <input
                  type={showPassword.confirm ? "text" : "password"}
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => togglePasswordVisibility("confirm")}
                  disabled={loading}
                >
                  {showPassword.confirm ? "🙈" : "👁️"}
                </button>
              </div>
              {form.confirmPassword && form.newPassword && (
                <small
                  className={`password-hint ${
                    form.newPassword === form.confirmPassword ? "match" : "mismatch"
                  }`}
                >
                  {form.newPassword === form.confirmPassword ? "✓ Passwords match" : "✗ Passwords don't match"}
                </small>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="co-btn co-btn--primary submit-btn"
              disabled={loading}
            >
              {loading ? "Updating..." : "Update Password"}
            </button>

            {/* Cancel Button */}
            <button
              type="button"
              className="co-btn co-btn--ghost cancel-btn"
              onClick={() => navigate("/account?tab=settings")}
              disabled={loading}
            >
              Cancel
            </button>
          </form>

          <div className="password-tips">
            <h3>Password Tips</h3>
            <ul>
              <li>Use a strong password with a mix of uppercase and lowercase letters</li>
              <li>Include numbers and special characters for better security</li>
              <li>Avoid using common words or personal information</li>
              <li>Never share your password with anyone</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
