import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authAPI } from "../../api";
import "../styles/Login.css";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(60);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const otpRefs = useRef([]);

  const otpValue = otpDigits.join("");

  useEffect(() => {
    if (step !== 2 || resendIn <= 0) return undefined;
    const timer = setInterval(() => setResendIn((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [step, resendIn]);

  const passwordError = useMemo(() => {
    if (!password) return "";
    if (password.length < 8) return t("forgot.passwordMin", "Minimum 8 characters required");
    if (!/[a-z]/.test(password)) return t("forgot.passwordLower", "Add at least 1 lowercase letter");
    if (!/[A-Z]/.test(password)) return t("forgot.passwordUpper", "Add at least 1 uppercase letter");
    if (!/[0-9]/.test(password)) return t("forgot.passwordNumber", "Add at least 1 number");
    return "";
  }, [password, t]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("forgot.validEmail", "Please enter a valid email"));
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.forgotPassword({ email: email.toLowerCase() });
      const devOtpText = response.data?.devOtp ? ` OTP: ${response.data.devOtp}` : "";
      setStep(2);
      setResendIn(60);
      setOtpDigits(["", "", "", "", "", ""]);
      setMessage(`${t("forgot.otpSent", "OTP sent to your email")}${devOtpText}`);
      requestAnimationFrame(() => otpRefs.current[0]?.focus());
    } catch (err) {
      setError(err.response?.data?.message || t("forgot.sendFailed", "Failed to send OTP"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otpValue)) {
      setError(t("forgot.validOtp", "Please enter a valid 6-digit OTP"));
      return;
    }

    setLoading(true);
    try {
      await authAPI.verifyForgotOtp({ email: email.toLowerCase(), otp: otpValue });
      setStep(3);
      setMessage(t("forgot.otpVerified", "OTP verified. Set your new password."));
    } catch (err) {
      setError(err.response?.data?.message || t("forgot.verifyFailed", "OTP verification failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError(t("forgot.passwordMismatch", "Passwords do not match"));
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword({
        email: email.toLowerCase(),
        otp: otpValue,
        password,
        confirmPassword,
      });
      setMessage(t("forgot.resetSuccess", "Password reset successful. Redirecting to login..."));
      setTimeout(() => navigate("/login", { replace: true }), 1200);
    } catch (err) {
      setError(err.response?.data?.message || t("forgot.resetFailed", "Failed to reset password"));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendIn > 0 || loading) return;

    setLoading(true);
    setError("");
    setMessage("");
    try {
      const response = await authAPI.resendOtp({ email: email.toLowerCase(), purpose: "reset" });
      const devOtpText = response.data?.devOtp ? ` OTP: ${response.data.devOtp}` : "";
      setMessage(`${t("forgot.otpResent", "OTP resent successfully")}${devOtpText}`);
      setResendIn(60);
      setOtpDigits(["", "", "", "", "", ""]);
      requestAnimationFrame(() => otpRefs.current[0]?.focus());
    } catch (err) {
      setError(err.response?.data?.message || t("forgot.resendFailed", "Failed to resend OTP"));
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
    <div className="login-wrapper">
      <div className="login-container">
        <div className="login-card">
          <h2>{t("forgot.title", "Forgot Password")}</h2>
          <p>{t("forgot.subtitle", "Secure reset with email OTP verification")}</p>

          {error && <div className="login-error">⚠️ {error}</div>}
          {message && <div className="login-success">✅ {message}</div>}

          {step === 1 && (
            <form onSubmit={handleSendOtp} className="register-form">
              <input
                type="email"
                placeholder={t("forgot.emailPlaceholder", "Enter your registered email")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? t("forgot.sendingOtp", "Sending OTP...") : t("forgot.sendOtp", "Send OTP")}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="register-form">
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
                    placeholder={t("forgot.otpDigit", "0")}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    maxLength={1}
                    style={{ width: "46px", textAlign: "center" }}
                    autoFocus={index === 0}
                  />
                ))}
              </div>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? t("forgot.verifying", "Verifying...") : t("forgot.verifyOtp", "Verify OTP")}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleResendOtp}
                disabled={resendIn > 0 || loading}
                style={{ background: resendIn > 0 ? "#b8a99a" : "#6B0F1A" }}
              >
                {resendIn > 0 ? t("forgot.resendIn", { defaultValue: "Resend OTP in {{seconds}}s", seconds: resendIn }) : t("forgot.resendOtp", "Resend OTP")}
              </button>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPassword} className="register-form">
              <div className="login-pass-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("forgot.newPassword", "New Password")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className="login-eye" onClick={() => setShowPassword((prev) => !prev)}>
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>

              <div className="login-pass-wrap">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder={t("forgot.confirmPassword", "Confirm Password")}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <button type="button" className="login-eye" onClick={() => setShowConfirmPassword((prev) => !prev)}>
                  {showConfirmPassword ? "🙈" : "👁️"}
                </button>
              </div>

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? t("forgot.resetting", "Resetting...") : t("forgot.resetPassword", "Reset Password")}
              </button>
            </form>
          )}

          <div className="login-links">
            <Link to="/login">{t("forgot.backToLogin", "Back to Login")}</Link>
          </div>
        </div>

        <div className="login-image">
          <div className="login-illus">
            <div className="login-illus-center">
              <span>🔐</span>
              <strong>{t("forgot.secureRecovery", "Secure Password Recovery")}</strong>
              <p>{t("forgot.recoveryHint", "Verify OTP and reset your password safely in minutes.")}</p>
              <div className="login-illus-badge">{t("forgot.protectedBy", "Protected by HastKalaHub")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
