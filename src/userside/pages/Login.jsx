// src/userside/pages/Login.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authAPI, getAuthSession, saveAuthSession } from "../../api";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import FormField from "../../components/ui/FormField";
import "../styles/Login.css";

const loginImage = "/images/loginimg.jpg";

function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/";
  const redirectTo = ["/login", "/register", "/forgot-password"].includes(from)
    ? "/"
    : from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [emailError, setEmailError] = useState("");

  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }

    const { token, role } = getAuthSession();
    if (token && role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    } else if (token && role === "artist") {
      navigate("/artist/dashboard", { replace: true });
    } else if (token && role === "user") {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  const validateEmail = (emailValue) => {
    if (!emailValue.trim()) {
      return "Email is required";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
      return "Please enter a valid email address";
    }
    return "";
  };

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    if (emailTouched) {
      setEmailError(validateEmail(value));
    }
    if (error) setError("");
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    setEmailError(validateEmail(email));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    const emailErr = validateEmail(email);
    if (emailErr) {
      setEmailError(emailErr);
      setEmailTouched(true);
      return;
    }

    if (!password) {
      return setError("Password is required");
    }

    if (password.length < 8) {
      return setError(t("login.errorPassword", "Password too short"));
    }

    setLoading(true);

    try {
      const res = await authAPI.login({
        email: email.toLowerCase(),
        password,
        rememberMe,
      });

      const data = res.data;
      const role = data?.user?.role || "user";

      saveAuthSession(data.token, data.user);

      if (rememberMe) {
        localStorage.setItem("rememberedEmail", email);
      } else {
        localStorage.removeItem("rememberedEmail");
      }

      setSuccessMessage("Login successful! Redirecting...");

      const roleRedirect = role === "admin"
        ? "/admin/dashboard"
        : role === "artist"
          ? "/artist/dashboard"
          : "/dashboard";

      navigate(roleRedirect, { replace: true });
    } catch (error) {
      setError(
        error.response?.data?.message ||
          t("login.error", "Invalid email or password")
      );
    } finally {
      setLoading(false);
    }
  };

  const ImageFallback = () => (
    <div className="login-illus">
      <div className="login-illus-center">
        <span>🧵</span>
        <strong>HastKalaHub</strong>
        <p>Your journey into exquisite craftsmanship begins here.</p>
        <div className="login-illus-badge">Authentic Artisanal Goods</div>
      </div>
      <div className="login-illus-circle login-illus-circle--1">✨</div>
      <div className="login-illus-circle login-illus-circle--2">🎨</div>
      <div className="login-illus-circle login-illus-circle--3">🏺</div>
    </div>
  );

  return (
    <div className="login-wrapper">
      <div className="login-container">
        <Card className="login-card">
          <h2>{t("login.welcome", "Welcome Back")}</h2>
          <p>{t("login.subtitle", "Please login to your account")}</p>

          {error && <div className="login-error">⚠️ {error}</div>}
          {successMessage && (
            <div className="login-success">✅ {successMessage}</div>
          )}

          <form onSubmit={handleSubmit} className="register-form" noValidate>
            <FormField label={t("login.email", "Email Address")} error={emailError}>
              <input
                type="email"
                value={email}
                onChange={handleEmailChange}
                onBlur={handleEmailBlur}
                className={emailError ? "error-input" : ""}
                required
              />
            </FormField>

            <FormField label={t("login.password", "Password")}> 
              <div className="login-pass-wrap">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  required
                />
                <button
                  type="button"
                  className="login-eye"
                  onClick={() => setShowPass(!showPass)}
                  tabIndex="-1"
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </FormField>

            <div className="login-options">
              <label className="remember-me">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <Link to="/forgot-password" className="forgot-link">
                {t("login.forgot", "Forgot Password?")}
              </Link>
            </div>

            <Button type="submit" variant="primary" disabled={loading} className="login-submit">
              {loading ? (
                <>
                  <span className="spinner"></span> Logging in...
                </>
              ) : (
                t("login.button", "Login")
              )}
            </Button>

            <div className="login-links">
              <span>Don't have an account?</span>
              <Link to="/register" className="register">
                {t("login.register", "Create Account")}
              </Link>
            </div>
          </form>
        </Card>

        <div className="login-image">
          {loginImage && !imgErr ? (
            <img
              src={loginImage}
              alt="Handicraft Illustration"
              onError={() => setImgErr(true)}
            />
          ) : (
            <ImageFallback />
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;