import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authAPI } from "../../api";
import "../styles/OtpVerification.css";

export default function OtpVerification() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [email] = useState(location.state?.email || "");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState("");
  const [globalSuccess, setGlobalSuccess] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [userRole] = useState(location.state?.role || "user");
  const otpRefs = useRef([]);
  const otpValue = otpDigits.join("");

  // Auto send OTP when component mounts if email is available
  useEffect(() => {
    if (!email) {
      setGlobalError(t("otp.emailMissing", "Email not found. Please register again."));
      setTimeout(() => {
        const registerPath = userRole === "artist" ? "/artist-register" : "/register";
        navigate(registerPath, { replace: true });
      }, 2000);
    }
  }, [email, navigate, t, userRole]);

  // Countdown timer for resend
  useEffect(() => {
    if (resendIn <= 0) return undefined;

    const timer = setInterval(() => {
      setResendIn((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [resendIn]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setGlobalError("");
    setGlobalSuccess("");

    if (!otpValue.trim()) {
      setGlobalError(t("otp.enterOtp", "Please enter the OTP"));
      return;
    }

    if (!/^\d{6}$/.test(otpValue.replace(/\s/g, ""))) {
      setGlobalError(t("otp.sixDigits", "OTP must be 6 digits"));
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.verifyOtp({
        email: email.toLowerCase().trim(),
        otp: otpValue.replace(/\s/g, ""),
      });

      if (response.data?.success) {
        setGlobalSuccess(t("otp.verified", "✓ Email verified successfully! Redirecting to login..."));
        setTimeout(() => {
          const loginPath = userRole === "artist" ? "/artist-login" : "/login";
          navigate(loginPath, { replace: true });
        }, 1500);
      }
    } catch (error) {
      const errorMsg =
        error.response?.data?.message ||
        error.message ||
        t("otp.verifyFailed", "Verification failed. Please try again.");
      setGlobalError(errorMsg);
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setGlobalError("");
    setGlobalSuccess("");
    setLoading(true);

    try {
      const response = await authAPI.resendOtp({
        email: email.toLowerCase().trim(),
        purpose: "register",
      });

      if (response.data?.success) {
        setGlobalSuccess(
          response.data?.devOtp
            ? `✓ New OTP: ${response.data.devOtp}`
            : t("otp.sent", "✓ OTP sent to your email")
        );
        setOtpDigits(["", "", "", "", "", ""]);
        setResendIn(60);
        requestAnimationFrame(() => otpRefs.current[0]?.focus());
      }
    } catch (error) {
      const errorMsg =
        error.response?.data?.message || t("otp.resendFailed", "Failed to resend OTP");
      setGlobalError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otpDigits];
    next[index] = value;
    setOtpDigits(next);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, event) => {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (event) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((digit, index) => {
      next[index] = digit;
    });
    setOtpDigits(next);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div className="otp-page">
      <div className="otp-blob otp-blob-1" />
      <div className="otp-blob otp-blob-2" />

      <div className="otp-card">
        {/* Brand */}
        <div className="otp-brand">
          <svg
            viewBox="0 0 36 36"
            fill="none"
            width="36"
            height="36"
          >
            <circle cx="18" cy="18" r="17" stroke="#c8763a" strokeWidth="1.5" />
            <path
              d="M11 25 C11 17 18 11 25 11 C25 19 18 25 11 25Z"
              fill="#c8763a"
              opacity="0.85"
            />
            <circle cx="18" cy="18" r="3" fill="#1a2318" />
          </svg>
          <div>
            <p className="otp-brand-name">HastKalaHub</p>
            <p className="otp-brand-sub">{t("otp.verifyEmail", "Verify Your Email")}</p>
          </div>
        </div>

        {/* Heading */}
        <h2 className="otp-heading">{t("otp.verifyHeading", "Verify Your Email ✓")}</h2>
        <p className="otp-subheading">
          {t("otp.enterCode", "Enter the 6-digit OTP sent to")} <strong>{email}</strong>
        </p>

        {/* Error Message */}
        {globalError && (
          <div className="otp-msg otp-msg--error">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{globalError}</span>
          </div>
        )}

        {/* Success Message */}
        {globalSuccess && (
          <div className="otp-msg otp-msg--success">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>{globalSuccess}</span>
          </div>
        )}

        {/* OTP Input Form */}
        <form className="otp-form" onSubmit={handleVerify} noValidate>
          <div className="otp-field">
            <label className="otp-label">
              {t("otp.enterOtpLabel", "Enter OTP")} <span className="otp-req">*</span>
            </label>
            <div
              style={{ display: "flex", gap: "10px", justifyContent: "center" }}
              onPaste={handleOtpPaste}
            >
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    otpRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  className="otp-input"
                  value={digit}
                  onChange={(event) => handleOtpChange(index, event.target.value)}
                  onKeyDown={(event) => handleOtpKeyDown(index, event)}
                  maxLength="1"
                  disabled={loading}
                  autoFocus={index === 0}
                  style={{ width: "46px", textAlign: "center" }}
                />
              ))}
            </div>
            <div className="otp-hint">
              {t("otp.digitsEntered", { defaultValue: "{{count}}/6 digits entered", count: otpValue.length })}
            </div>
          </div>

          {/* Verify Button */}
          <button
            type="submit"
            className="otp-btn otp-btn--verify"
            disabled={otpValue.length < 6 || loading}
          >
            {loading ? t("otp.verifying", "Verifying...") : t("otp.verifyOtp", "Verify OTP")}
          </button>
        </form>

        {/* Resend Option */}
        <div className="otp-footer">
          <p className="otp-footer-text">{t("otp.didntReceive", "Didn't receive the OTP?")}</p>
          {resendIn > 0 ? (
            <span className="otp-resend-timer">
              {t("otp.resendIn", { defaultValue: "Resend in {{seconds}}s", seconds: resendIn })}
            </span>
          ) : (
            <button
              type="button"
              className="otp-resend-btn"
              onClick={handleResend}
              disabled={loading}
            >
              {t("otp.generate", "Generate OTP")}
            </button>
          )}
        </div>

        {/* Footer Info */}
        <div className="otp-info">
          <p className="otp-info-text">
            {t("otp.trouble", "Having trouble? Contact support@hastkalahub.com")}
          </p>
        </div>
      </div>
    </div>
  );
}
