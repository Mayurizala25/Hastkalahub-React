import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../../api";
import "../style/ArtistForgotPassword.css";

// ── Step constants ────────────────────────────────────────────
const STEP_EMAIL  = 1;
const STEP_OTP    = 2;
const STEP_RESET  = 3;
const STEP_DONE   = 4;

// ── Password strength ─────────────────────────────────────────
const getStrength = (p) => {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 6)  s++;
  if (p.length >= 10) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(s, 4);
};
const STR_LABEL = ["", "Weak", "Fair", "Good", "Strong"];
const STR_CLASS = ["", "afp-str-weak", "afp-str-fair", "afp-str-good", "afp-str-strong"];

export default function ArtistForgotPassword() {
  const navigate = useNavigate();

  const [step,       setStep]       = useState(STEP_EMAIL);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const [email,      setEmail]      = useState("");
  const [emailErr,   setEmailErr]   = useState("");
  const [otp,        setOtp]        = useState(["", "", "", "", "", ""]);
  const [otpError,   setOtpError]   = useState("");
  const [resendSecs, setResendSecs] = useState(0);
  const [generatedOTP, setGeneratedOTP] = useState("");
  const [showPass,   setShowPass]   = useState(false);
  const [showConfirm,setShowConfirm]= useState(false);
  const [passwords,  setPasswords]  = useState({ password: "", confirm: "" });
  const [passErrs,   setPassErrs]   = useState({ password: "", confirm: "" });

  const otpRefs = useRef([]);
  const timerRef = useRef(null);

  // ── Resend countdown timer ────────────────────────────────
  useEffect(() => {
    if (resendSecs <= 0) return;
    timerRef.current = setTimeout(() => setResendSecs((s) => s - 1), 1000);
    return () => clearTimeout(timerRef.current);
  }, [resendSecs]);

  // ── STEP 1: Verify email ──────────────────────────────────
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setGeneratedOTP("");
    if (!email.trim()) { setEmailErr("Email address is required."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailErr("Enter a valid email address."); return;
    }
    setEmailErr("");
    setLoading(true);

    try {
      const response = await authAPI.forgotPassword({ email: email.toLowerCase().trim() });
      setGeneratedOTP(response.data?.devOtp || "");
      setResendSecs(60);
      setStep(STEP_OTP);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  // ── STEP 2: OTP input handlers ────────────────────────────
  const handleOtpChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setOtpError("");
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0)
      otpRefs.current[index - 1]?.focus();
    if (e.key === "ArrowLeft" && index > 0) otpRefs.current[index - 1]?.focus();
    if (e.key === "ArrowRight" && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newOtp = [...otp];
    pasted.split("").forEach((ch, i) => { if (i < 6) newOtp[i] = ch; });
    setOtp(newOtp);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setOtpError("");
    const entered = otp.join("");
    if (entered.length < 6) { setOtpError("Please enter all 6 digits."); return; }
    setLoading(true);
    try {
      const response = await authAPI.verifyForgotOtp({
        email: email.toLowerCase().trim(),
        otp: entered,
      });
      if (response.data?.success) {
        setStep(STEP_RESET);
      }
    } catch (err) {
      setOtpError(err.response?.data?.message || "Incorrect OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendSecs > 0) return;
    setLoading(true);
    setError("");
    setOtpError("");
    try {
      const response = await authAPI.resendOtp({ email: email.toLowerCase().trim(), purpose: "reset" });
      setGeneratedOTP(response.data?.devOtp || "");
      setOtp(["", "", "", "", "", ""]);
      setResendSecs(60);
      otpRefs.current[0]?.focus();
    } catch (err) {
      setOtpError(err.response?.data?.message || "Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  // ── STEP 3: Reset password ────────────────────────────────
  const validatePasswords = () => {
    const errs = { password: "", confirm: "" };
    if (!passwords.password)          errs.password = "New password is required.";
    else if (passwords.password.length < 6) errs.password = "Min. 6 characters required.";
    else if (passwords.password.length > 32) errs.password = "Max. 32 characters allowed.";
    if (!passwords.confirm)           errs.confirm = "Please confirm your password.";
    else if (passwords.confirm !== passwords.password) errs.confirm = "Passwords do not match.";
    return errs;
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const errs = validatePasswords();
    setPassErrs(errs);
    if (errs.password || errs.confirm) return;

    setLoading(true);
    try {
      const response = await authAPI.resetPassword({
        email: email.toLowerCase().trim(),
        otp: otp.join(""),
        password: passwords.password,
        confirmPassword: passwords.confirm,
      });
      if (response.data?.success) {
        setStep(STEP_DONE);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  const pStr = getStrength(passwords.password);

  // ── Progress indicator ────────────────────────────────────
  const steps = ["Email", "Verify OTP", "New Password", "Done"];

  return (
    <div className="afp-page">
      <div className="afp-blob afp-blob-1" />
      <div className="afp-blob afp-blob-2" />

      <div className="afp-card">

        {/* ── Brand ── */}
        <div className="afp-brand">
          <svg viewBox="0 0 36 36" fill="none" width="34" height="34">
            <circle cx="18" cy="18" r="17" stroke="#c8763a" strokeWidth="1.5"/>
            <path d="M11 25 C11 17 18 11 25 11 C25 19 18 25 11 25Z" fill="#c8763a" opacity="0.85"/>
            <circle cx="18" cy="18" r="3" fill="#1a2318"/>
          </svg>
          <div>
            <p className="afp-brand-name">HastKalaHub</p>
            <p className="afp-brand-sub">Artist Portal</p>
          </div>
        </div>

        {/* ── Step progress bar ── */}
        <div className="afp-progress">
          {steps.map((label, i) => (
            <div key={label} className="afp-progress-item">
              <div className={`afp-progress-dot ${
                step > i + 1 ? "afp-done" : step === i + 1 ? "afp-active" : ""
              }`}>
                {step > i + 1 ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                ) : (i + 1)}
              </div>
              <span className={`afp-progress-label ${step === i + 1 ? "afp-active-label" : ""}`}>
                {label}
              </span>
              {i < steps.length - 1 && (
                <div className={`afp-progress-line ${step > i + 1 ? "afp-line-done" : ""}`} />
              )}
            </div>
          ))}
        </div>

        {/* ── Global error ── */}
        {error && <div className="afp-msg afp-msg--error">⚠ {error}</div>}

        {/* ════════ STEP 1 — EMAIL ════════ */}
        {step === STEP_EMAIL && (
          <form className="afp-form" onSubmit={handleEmailSubmit} noValidate>
            <div className="afp-icon-wrap">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c8763a" strokeWidth="1.8">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            </div>
            <h2 className="afp-heading">Forgot Password?</h2>
            <p className="afp-subheading">
              Enter your registered email. We'll send you a 6-digit OTP to reset your password.
            </p>

            <div className="afp-field">
              <label className="afp-label">Email Address <span className="afp-req">*</span></label>
              <input
                className={`afp-input ${emailErr ? "afp-input--error" : ""}`}
                type="email"
                placeholder="yourname@email.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setEmailErr(""); }}
                autoComplete="email"
                autoFocus
              />
              {emailErr && <span className="afp-field-err">⚠ {emailErr}</span>}
            </div>

            <button className="afp-submit" type="submit" disabled={loading}>
              {loading ? "Checking…" : "Send OTP →"}
            </button>

            <p className="afp-back">
              Remember your password?{" "}
              <Link to="/artist-login" className="afp-link">Sign In</Link>
            </p>
          </form>
        )}

        {/* ════════ STEP 2 — OTP ════════ */}
        {step === STEP_OTP && (
          <form className="afp-form" onSubmit={handleOtpSubmit} noValidate>
            <div className="afp-icon-wrap">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c8763a" strokeWidth="1.8">
                <rect x="5" y="11" width="14" height="10" rx="2"/>
                <path d="M8 11V7a4 4 0 018 0v4"/>
              </svg>
            </div>
            <h2 className="afp-heading">Enter OTP</h2>
            <p className="afp-subheading">
              A 6-digit code was sent to <strong>{email}</strong>. It expires in 5 minutes.
            </p>

            {/* DEV hint — remove in production */}
            {generatedOTP && (
              <div className="afp-dev-hint">
                🛠 Dev mode OTP: <strong>{generatedOTP}</strong>
              </div>
            )}

            {/* OTP boxes */}
            <div className="afp-otp-row" onPaste={handleOtpPaste}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (otpRefs.current[i] = el)}
                  className={`afp-otp-box ${otpError ? "afp-otp-box--error" : digit ? "afp-otp-box--filled" : ""}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  autoFocus={i === 0}
                />
              ))}
            </div>
            {otpError && <span className="afp-field-err" style={{ textAlign: "center" }}>⚠ {otpError}</span>}

            <button className="afp-submit" type="submit">
              Verify OTP →
            </button>

            {/* Resend */}
            <p className="afp-resend">
              Didn't receive the code?{" "}
              {resendSecs > 0 ? (
                <span className="afp-resend-timer">Resend in {resendSecs}s</span>
              ) : (
                <button type="button" className="afp-link-btn" onClick={handleResend}>
                  Resend OTP
                </button>
              )}
            </p>

            <p className="afp-back">
              <button type="button" className="afp-link-btn" onClick={() => { setStep(STEP_EMAIL); setError(""); }}>
                ← Change email
              </button>
            </p>
          </form>
        )}

        {/* ════════ STEP 3 — NEW PASSWORD ════════ */}
        {step === STEP_RESET && (
          <form className="afp-form" onSubmit={handleResetSubmit} noValidate>
            <div className="afp-icon-wrap">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c8763a" strokeWidth="1.8">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <h2 className="afp-heading">Set New Password</h2>
            <p className="afp-subheading">
              Choose a strong new password for your account.
            </p>

            {/* New password */}
            <div className="afp-field">
              <label className="afp-label">New Password <span className="afp-req">*</span></label>
              <div className="afp-pass-wrap">
                <input
                  className={`afp-input ${passErrs.password ? "afp-input--error" : passwords.password && !passErrs.password ? "afp-input--ok" : ""}`}
                  type={showPass ? "text" : "password"}
                  placeholder="Min. 6 characters"
                  value={passwords.password}
                  onChange={(e) => {
                    setPasswords((p) => ({ ...p, password: e.target.value }));
                    setPassErrs((p) => ({ ...p, password: "" }));
                  }}
                  autoFocus
                />
                <button type="button" className="afp-eye" onClick={() => setShowPass(!showPass)}>
                  {showPass ? "🙈" : "👁"}
                </button>
              </div>
              {passErrs.password && <span className="afp-field-err">⚠ {passErrs.password}</span>}
              {passwords.password && (
                <div className="afp-strength">
                  <div className="afp-strength-bar">
                    {[1,2,3,4].map((i) => (
                      <div key={i} className={`afp-strength-seg ${pStr >= i ? STR_CLASS[pStr] : ""}`} />
                    ))}
                  </div>
                  <span className={`afp-strength-txt ${STR_CLASS[pStr]}`}>{STR_LABEL[pStr]}</span>
                </div>
              )}
            </div>

            {/* Confirm password */}
            <div className="afp-field">
              <label className="afp-label">Confirm Password <span className="afp-req">*</span></label>
              <div className="afp-pass-wrap">
                <input
                  className={`afp-input ${passErrs.confirm ? "afp-input--error" : passwords.confirm && !passErrs.confirm ? "afp-input--ok" : ""}`}
                  type={showConfirm ? "text" : "password"}
                  placeholder="Re-enter new password"
                  value={passwords.confirm}
                  onChange={(e) => {
                    setPasswords((p) => ({ ...p, confirm: e.target.value }));
                    setPassErrs((p) => ({ ...p, confirm: "" }));
                  }}
                />
                <button type="button" className="afp-eye" onClick={() => setShowConfirm(!showConfirm)}>
                  {showConfirm ? "🙈" : "👁"}
                </button>
              </div>
              {passErrs.confirm && <span className="afp-field-err">⚠ {passErrs.confirm}</span>}
            </div>

            <button className="afp-submit" type="submit" disabled={loading}>
              {loading ? "Saving…" : "Reset Password →"}
            </button>
          </form>
        )}

        {/* ════════ STEP 4 — DONE ════════ */}
        {step === STEP_DONE && (
          <div className="afp-form afp-done">
            <div className="afp-done-icon">✓</div>
            <h2 className="afp-heading">Password Reset!</h2>
            <p className="afp-subheading">
              Your password has been updated successfully. You can now sign in with your new password.
            </p>
            <button
              className="afp-submit"
              onClick={() => navigate("/artist-login", { replace: true })}
            >
              Go to Sign In →
            </button>
          </div>
        )}

        {/* Footer */}
        {step !== STEP_DONE && (
          <div className="afp-footer">
            <Link to="/" className="afp-footer-link">← Back to Store</Link>
            <span className="afp-footer-dot">·</span>
            <Link to="/artist-register" className="afp-footer-link">Create Account</Link>
          </div>
        )}

      </div>
    </div>
  );
}