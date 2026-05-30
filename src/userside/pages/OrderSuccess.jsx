// src/userside/pages/OrderSuccess.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function OrderSuccess() {
  const { t } = useTranslation();
  return (
    <div style={{
      minHeight: "70vh", display: "flex", alignItems: "center",
      justifyContent: "center", padding: "60px 20px",
      background: "#faf7f3", fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{
        background: "#fff", borderRadius: 24, padding: "48px 40px",
        textAlign: "center", maxWidth: 480, width: "100%",
        boxShadow: "0 8px 40px rgba(0,0,0,0.08)",
        border: "1px solid #f0ede8",
      }}>
        <div style={{ fontSize: 72, marginBottom: 20 }}>🎉</div>
        <h1 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 28, color: "#3d2b1a", margin: "0 0 12px",
        }}>
          {t("checkout.successTitle")}
        </h1>
        <p style={{ color: "#888", marginBottom: 32, lineHeight: 1.6 }}>
          {t("checkout.successMsg")}
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/orders" style={{
            padding: "12px 24px", borderRadius: 12,
            background: "linear-gradient(135deg, #8b5e3c 0%, #5a3e2b 100%)",
            color: "#fff", textDecoration: "none",
            fontWeight: 700, fontSize: 14,
          }}>
            {t("checkout.trackOrder")}
          </Link>
          <Link to="/products" style={{
            padding: "12px 24px", borderRadius: 12,
            background: "#fff", color: "#5a3e2b",
            border: "2px solid #e8e2d8",
            textDecoration: "none", fontWeight: 700, fontSize: 14,
          }}>
            {t("checkout.continueShopping")}
          </Link>
        </div>
      </div>
    </div>
  );
}