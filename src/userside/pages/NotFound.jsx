// src/userside/pages/NotFound.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "../styles/NotFound.css";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="notfound">
      <div className="nf-inner">
        <span className="nf-emoji">🧵</span>
        <h1>404</h1>
        <h2>{t("errors.404")}</h2>
        <p>{t("errors.404msg")}</p>
        <Link to="/" className="nf-btn">{t("errors.goHome")}</Link>
      </div>
    </div>
  );
}