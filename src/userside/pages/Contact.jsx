// src/userside/pages/Contact.jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import "../styles/Contact.css";

export default function Contact() {
  const { t } = useTranslation();
  const [form, setForm]     = useState({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState(""); // "" | "sending" | "success" | "error"

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("sending");
    await new Promise(r => setTimeout(r, 1200)); // Replace with real API
    setStatus("success");
    setForm({ name: "", email: "", subject: "", message: "" });
  }

  const INFO = [
    { icon: "📍", label: t("contact.address"),   value: "Rajkot, Gujarat, India" },
    { icon: "📞", label: t("contact.phone"),      value: "+91 98765 43210" },
    { icon: "✉️",  label: t("contact.emailLabel"), value: "hello@hastkalahub.com" },
    { icon: "🕐", label: t("contact.hours"),      value: t("contact.hoursValue") },
  ];

  return (
    <div className="contact-page">

      {/* Hero */}
      <div className="contact-hero">
        <div className="container">
          <h1>{t("contact.title")}</h1>
          <p>{t("contact.subtitle")}</p>
        </div>
      </div>

      <div className="container contact-layout">

        {/* Form */}
        <div className="contact-form-wrap">
          <h2>Send a Message</h2>

          {status === "success" && (
            <div className="contact-success">
              ✅ {t("contact.success")}
            </div>
          )}
          {status === "error" && (
            <div className="contact-error">
              ⚠️ {t("contact.error")}
            </div>
          )}

          <form className="contact-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>{t("contact.name")}</label>
                <input name="name" value={form.name} onChange={handleChange}
                  placeholder="Your full name" required />
              </div>
              <div className="form-group">
                <label>{t("contact.email")}</label>
                <input name="email" type="email" value={form.email} onChange={handleChange}
                  placeholder="your@email.com" required />
              </div>
            </div>
            <div className="form-group">
              <label>{t("contact.subject")}</label>
              <input name="subject" value={form.subject} onChange={handleChange}
                placeholder="What's this about?" required />
            </div>
            <div className="form-group">
              <label>{t("contact.message")}</label>
              <textarea name="message" value={form.message} onChange={handleChange}
                placeholder="Write your message here…" rows={5} required />
            </div>
            <button type="submit" className="contact-submit" disabled={status === "sending"}>
              {status === "sending" ? t("contact.sending") : t("contact.send")}
            </button>
          </form>
        </div>

        {/* Info */}
        <div className="contact-info">
          <h2>Get in Touch</h2>
          <div className="info-list">
            {INFO.map(item => (
              <div className="info-item" key={item.label}>
                <span className="info-icon">{item.icon}</span>
                <div>
                  <strong>{item.label}</strong>
                  <span>{item.value}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="contact-map">
            <div className="map-placeholder">
              <span>🗺️</span>
              <p>Rajkot, Gujarat</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}