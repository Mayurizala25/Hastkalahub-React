import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authAPI, getAuthSession, saveAuthSession } from "../../api";
import "../style/ArtistLogin.css";

export default function ArtistLogin() {
  const navigate = useNavigate();
  const [loading,     setLoading]     = useState(false);
  const [showPass,    setShowPass]    = useState(false);
  const [globalError, setGlobalError] = useState("");

  const [form,    setForm]    = useState({ email: "", password: "" });
  const [errors,  setErrors]  = useState({ email: "", password: "" });
  const [touched, setTouched] = useState({ email: false, password: false });

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const normalizeEmail = (value = "") => value.trim().toLowerCase();

  // ── If already logged in → go straight to dashboard ──────
  useEffect(() => {
    const { token, role } = getAuthSession();
    if (token && role === "artist") navigate("/artist/dashboard", { replace: true });
  }, [navigate]);

  // ── Validators ────────────────────────────────────────────
  const validate = {
    email:    (v) => !normalizeEmail(v)
                      ? "Email address is required."
                      : normalizeEmail(v).length > 254
                        ? "Email address is too long."
                        : !EMAIL_REGEX.test(normalizeEmail(v))
                        ? "Enter a valid email address."
                        : "",
    password: (v) => !v
                      ? "Password is required."
                      : v !== v.trim()
                        ? "Password cannot start or end with spaces."
                        : v.length < 8
                          ? "Password must be at least 8 characters."
                          : v.length > 72
                            ? "Password cannot exceed 72 characters."
                          : "",
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (touched[name]) setErrors((p) => ({ ...p, [name]: validate[name](value) }));
    setGlobalError("");
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const sanitizedValue = name === "email" ? normalizeEmail(value) : value;

    if (name === "email" && sanitizedValue !== value) {
      setForm((p) => ({ ...p, email: sanitizedValue }));
    }

    setTouched((p) => ({ ...p, [name]: true }));
    setErrors((p)  => ({ ...p, [name]: validate[name](sanitizedValue) }));
  };

  // ── Submit ────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setGlobalError("");

    const normalizedEmail = normalizeEmail(form.email);
    const normalizedPassword = form.password;

    const emailErr = validate.email(normalizedEmail);
    const passErr  = validate.password(normalizedPassword);
    setErrors({ email: emailErr, password: passErr });
    setTouched({ email: true, password: true });
    if (emailErr || passErr) return;

    setForm((p) => ({ ...p, email: normalizedEmail }));

    setLoading(true);
    try {
      const response = await authAPI.login({
        email: normalizedEmail,
        password: normalizedPassword,
      });

      if (response.data?.success) {
        const { token, user } = response.data;
        
        // Check if user role is artist
        if (user.role !== "artist") {
          setGlobalError(`This login is for artists only. Please use the appropriate login for ${user.role}s.`);
          setLoading(false);
          return;
        }

        saveAuthSession(token, user);

        // Redirect to artist dashboard
        navigate("/artist/dashboard", { replace: true });
      }
    } catch (error) {
      const status = error.response?.status;
      const backendMessage = error.response?.data?.message;
      const errorMsg =
        status === 403
          ? backendMessage || "Please verify your email OTP before login."
          : status === 401
            ? backendMessage || "Invalid email or password."
            : backendMessage || error.message || "Login failed. Please try again.";
      setGlobalError(errorMsg);
      setLoading(false);
    }
  };

  const inputClass = (field) =>
    `al-input${
      errors[field] && touched[field]
        ? " al-input--error"
        : !errors[field] && touched[field] && form[field]
          ? " al-input--ok"
          : ""
    }`;

  return (
    <div className="al-page">
      <div className="al-blob al-blob-1" />
      <div className="al-blob al-blob-2" />

      <div className="al-card al-card--login">

        {/* ── Brand ── */}
        <div className="al-brand">
          <svg viewBox="0 0 36 36" fill="none" width="36" height="36">
            <circle cx="18" cy="18" r="17" stroke="#c8763a" strokeWidth="1.5"/>
            <path d="M11 25 C11 17 18 11 25 11 C25 19 18 25 11 25Z" fill="#c8763a" opacity="0.85"/>
            <circle cx="18" cy="18" r="3" fill="#1a2318"/>
          </svg>
          <div>
            <p className="al-brand-name">HastKalaHub</p>
            <p className="al-brand-sub">Artist Portal</p>
          </div>
        </div>

        {/* ── Heading ── */}
        <h2 className="al-heading">Welcome back ✦</h2>
        <p className="al-subheading">Sign in to manage your craft store</p>

        {/* ── Global error ── */}
        {globalError && (
          <div className="al-msg al-msg--error">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{globalError}</span>
            {/* Show shortcut link based on error type */}
            {globalError.includes("password") && (
              <Link to="/artist-forgot-password" className="al-error-action">
                Reset →
              </Link>
            )}
            {globalError.includes("register") && (
              <Link to="/artist-register" className="al-error-action">
                Register →
              </Link>
            )}
          </div>
        )}

        {/* ── Form ── */}
        <form className="al-form" onSubmit={handleSubmit} noValidate>

          {/* Email */}
          <div className="al-field">
            <label className="al-label">
              Email Address <span className="al-req">*</span>
            </label>
            <input
              className={inputClass("email")}
              type="email"
              name="email"
              placeholder="yourname@email.com"
              value={form.email}
              onChange={handleChange}
              onBlur={handleBlur}
              autoComplete="email"
              autoFocus
            />
            {touched.email && errors.email && (
              <span className="al-field-err">⚠ {errors.email}</span>
            )}
          </div>

          {/* Password */}
          <div className="al-field">
            <div className="al-label-row">
              <label className="al-label">
                Password <span className="al-req">*</span>
              </label>
              <Link to="/artist-forgot-password" className="al-forgot">
                Forgot password?
              </Link>
            </div>
            <div className="al-pass-wrap">
              <input
                className={inputClass("password")}
                type={showPass ? "text" : "password"}
                name="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                onBlur={handleBlur}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="al-eye"
                onClick={() => setShowPass(!showPass)}
                tabIndex={-1}
              >
                {showPass ? "🙈" : "👁"}
              </button>
            </div>
            {touched.password && errors.password && (
              <span className="al-field-err">⚠ {errors.password}</span>
            )}
          </div>

          {/* Submit */}
          <button className="al-submit" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign In →"}
          </button>

        </form>
       {/* ── Divider ── */}
        <div className="al-divider"><span>New to HastKalaHub?</span></div>

        {/* ── Register CTA ── */}
        <Link to="/artist-register" className="al-register-btn">
          Create Artist Account →
        </Link>

        {/* ── Footer ── */}
        <div className="al-footer">
          <Link to="/" className="al-footer-link">← Back to Store</Link>
          <span className="al-footer-dot">·</span>
          <Link to="/artist-register" className="al-footer-link">Register</Link>
          <span className="al-footer-dot">·</span>
          <Link to="/admin-login" className="al-footer-link">Admin</Link>
        </div>

      </div>
    </div>
  );
}