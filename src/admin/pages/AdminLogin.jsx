import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { adminAPI, getAuthSession, saveAuthSession } from "../../api";
import "../style/AdminLogin.css";

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  React.useEffect(() => {
    const { token, role } = getAuthSession();
    if (token && role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }

    if (!password || password.trim().length < 8) {
      setError("Password must be at least 8 characters.");
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await adminAPI.login({ email: normalizedEmail, password });
      const data = res.data;

      if (data.user.role === 'admin') {
        saveAuthSession(data.token, data.user);

        setLoggedIn(true);
        setIsLoading(false);
        setTimeout(() => navigate("/admin/dashboard", { replace: true }), 600);
      } else {
        setIsLoading(false);
        setShake(true);
        setError("Invalid administrator credentials.");
        setTimeout(() => setShake(false), 500);
      }
    } catch (error) {
      setIsLoading(false);
      setShake(true);
      const apiMessage = error.response?.data?.message;
      const isNetworkError = !error.response;
      setError(apiMessage || (isNetworkError ? "Cannot connect to server. Start backend on port 5000." : "Login failed"));
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div className="admin-login-wrapper">
      <div className="login-shell">
        <div className="left-panel">
          <h2>HastKalaHub</h2>
          <p>Secure Administrator Access</p>
        </div>
        <div className="right-panel">
          {loggedIn ? (
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ color: '#6B0F1A' }}>Success!</h2>
              <p>Verifying identity and opening dashboard...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <h2>Admin Login</h2>
              {error && <p className="error-text" style={{ color: 'red', fontSize: '14px' }}>{error}</p>}
              
              <div style={{ marginBottom: '15px' }}>
                <label>Email Address</label>
                <input 
                  className="input-field" 
                  type="email" 
                  placeholder="admin@hastkalahub.com"
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                />
              </div>
<div style={{ marginBottom: '15px', position: "relative" }}>
  <label>Password</label>

  <input 
    className="input-field"
    type={showPassword ? "text" : "password"}
    placeholder="••••••••"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    required
  />

  {/* Eye Toggle Button */}
  <span
    onClick={() => setShowPassword(!showPassword)}
    style={{
      position: "absolute",
      right: "12px",
      top: "38px",
      cursor: "pointer",
      fontSize: "18px",
      color: "#6B0F1A"
    }}
  >
    {showPassword ? "🙈" : "👁️"}
  </span>
</div>        <button 
                className={`submit-btn ${shake ? 'shake' : ''}`} 
                type="submit" 
                disabled={isLoading}
              >
                {isLoading ? "Authenticating..." : "Login to Dashboard"}
              </button>
              <div className="forgot-link-row">
                <Link to="/admin-forgot-password" className="forgot-link">
                  Forgot Password?
                </Link>
              </div>            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;