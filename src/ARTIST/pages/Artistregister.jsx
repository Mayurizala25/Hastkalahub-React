import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../../api";
import categoryService, { defaultHandmadeCategories } from "../../services/categoryService";
import "../style/ArtistRegister.css";

const CRAFTS = [
  ...defaultHandmadeCategories,
  "Other",
];

const STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh",
  "Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka",
  "Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram",
  "Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana",
  "Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
];

const INITIAL = {
  name:"", email:"", password:"", confirmPassword:"",
  phone:"", gender:"", craft:"", experience:"",
  address:"", city:"", state:"", zip:"",
  bio:"", profileImage:"", instagram:"", website:"", whatsapp:"", portfolioImages:"",
};

// ── Validation rules ─────────────────────────────────────────
const validate = (field, value, allValues = {}) => {
  switch (field) {
    case "name":
      if (!value.trim())         return "Full name is required.";
      if (value.trim().length < 2) return "Name must be at least 2 characters.";
      if (!/^[a-zA-Z\s.'-]+$/.test(value)) return "Name can only contain letters.";
      return "";
    case "email":
      if (!value.trim())         return "Email address is required.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
      return "";
    case "password":
      if (!value)                return "Password is required.";
      if (value.length < 8)      return "Password must be at least 8 characters.";
      if (value.length > 32)     return "Password cannot exceed 32 characters.";
      if (!/[a-z]/.test(value))  return "Password must contain at least one lowercase letter.";
      if (!/[A-Z]/.test(value))  return "Password must contain at least one uppercase letter.";
      if (!/[0-9]/.test(value))  return "Password must contain at least one number.";
      return "";
    case "confirmPassword":
      if (!value)                return "Please confirm your password.";
      if (value !== allValues.password) return "Passwords do not match.";
      return "";
    case "phone":
      if (!value.trim())         return "Phone number is required.";
      if (!/^\d{10}$/.test(value.replace(/\D/g, ""))) return "Phone number must be exactly 10 digits.";
      return "";
    case "gender":
      if (!value)                return "Please select your gender.";
      return "";
    case "craft":
      if (!value)                return "Please select your craft speciality.";
      return "";
    case "address":
      if (!value.trim())         return "Address is required.";
      if (value.trim().length < 5) return "Please enter a complete address.";
      return "";
    case "city":
      if (!value.trim())         return "City is required.";
      if (!/^[a-zA-Z\s.'-]+$/.test(value)) return "Enter a valid city name.";
      return "";
    case "state":
      if (!value)                return "Please select your state.";
      return "";
    case "zip":
      if (!value.trim())         return "PIN code is required.";
      if (!/^\d{6}$/.test(value)) return "PIN code must be exactly 6 digits.";
      return "";
    default: return "";
  }
};

// ── Password strength ────────────────────────────────────────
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
const STR_CLASS = ["", "str-weak", "str-fair", "str-good", "str-strong"];

const EXPERIENCE_MAP = {
  "": 0,
  "Less than 1 year": 0,
  "1–2 years": 2,
  "3–5 years": 5,
  "6–10 years": 10,
  "More than 10 years": 12,
};

export default function ArtistRegister() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL);
  const [errors,   setErrors]   = useState({});
  const [touched,  setTouched]  = useState({});
  const [showPass, setShowPass]           = useState(false);
  const [showConfirm, setShowConfirm]     = useState(false);
  const [globalSuccess, setGlobalSuccess] = useState("");
  const [globalError,   setGlobalError]   = useState("");
  const [loading, setLoading]             = useState(false);
  const [craftOptions, setCraftOptions]   = useState(CRAFTS);

  const pStr = getStrength(formData.password);

  useEffect(() => {
    const fetchCategoryOptions = async () => {
      try {
        const categories = await categoryService.getCategories();
        if (categories.length) {
          setCraftOptions([
            ...categories.map((category) => category.name),
            "Other",
          ]);
        }
      } catch {
        setCraftOptions(CRAFTS);
      }
    };

    fetchCategoryOptions();
  }, []);

  // ── Handle input change ──────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    let nextValue = value;

    if (name === "phone") {
      nextValue = value.replace(/\D/g, "").slice(0, 10);
    }

    if (name === "zip") {
      nextValue = value.replace(/\D/g, "").slice(0, 6);
    }

    setFormData((p) => ({ ...p, [name]: nextValue }));
    if (touched[name]) {
      setErrors((p) => ({
        ...p,
        [name]: validate(name, nextValue, { ...formData, [name]: nextValue }),
        // re-validate confirmPassword when password changes
        ...(name === "password"
          ? { confirmPassword: validate("confirmPassword", formData.confirmPassword, { password: nextValue }) }
          : {}),
      }));
    }
  };

  // ── Handle blur ──────────────────────────────────────────
  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((p) => ({ ...p, [name]: true }));
    setErrors((p) => ({ ...p, [name]: validate(name, value, formData) }));
  };

  // ── Submit ───────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setGlobalError(""); setGlobalSuccess("");

    // Validate all fields
    const allTouched = Object.keys(INITIAL).reduce((a, k) => ({ ...a, [k]: true }), {});
    const allErrors  = Object.keys(INITIAL).reduce((a, k) => ({
      ...a, [k]: validate(k, formData[k], formData),
    }), {});

    setTouched(allTouched);
    setErrors(allErrors);

    if (Object.values(allErrors).some(Boolean)) {
      setGlobalError("Please fix the errors highlighted below.");
      return;
    }

    setLoading(true);
    try {
      const normalizedEmail = formData.email.trim().toLowerCase();
      const emailCheck = await authAPI.checkEmailAvailability(normalizedEmail);
      if (!emailCheck.data?.available) {
        setErrors((p) => ({ ...p, email: "Email already exists." }));
        setTouched((p) => ({ ...p, email: true }));
        setGlobalError("Email already exists. Please use a different email.");
        setLoading(false);
        return;
      }

      const payload = {
        name: formData.name.trim(),
        email: normalizedEmail,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        phone: formData.phone.replace(/\D/g, ""),
        gender: formData.gender,
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state,
        zip: formData.zip.replace(/\D/g, ""),
        role: "artist",
        craftCategory: formData.craft,
        experienceYears: EXPERIENCE_MAP[formData.experience] ?? 0,
        bio: formData.bio.trim(),
        profileImage: formData.profileImage.trim(),
        portfolioImages: formData.portfolioImages
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        socialLinks: {
          instagram: formData.instagram.trim(),
          website: formData.website.trim(),
        },
        contactInfo: {
          phone: formData.phone.replace(/\D/g, ""),
          email: normalizedEmail,
          whatsapp: formData.whatsapp.replace(/\D/g, ""),
        },
      };

      const { data } = await authAPI.register(payload);
      const responseMessage = data?.message || "Artist registration successful.";

      setGlobalSuccess(`${responseMessage} Redirecting to OTP verification...`);
      setFormData(INITIAL);
      setErrors({});
      setTouched({});
      setTimeout(() => {
        navigate("/verify-otp", {
          replace: true,
          state: { email: payload.email, role: "artist" },
        });
      }, 900);
    } catch (error) {
      setGlobalError(error.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Field helper ─────────────────────────────────────────
  const f = (name) => ({
    name,
    value: formData[name],
    onChange: handleChange,
    onBlur: handleBlur,
    className: `ar-input${touched[name] && errors[name] ? " ar-input--error" : ""}${touched[name] && !errors[name] ? " ar-input--ok" : ""}`,
  });

  return (
    <div className="ar-wrapper">
      <div className="ar-container">

        {/* ── Left: Form ── */}
        <div className="ar-form-side">
          {/* Brand */}
          <div className="ar-brand">
            <svg viewBox="0 0 36 36" fill="none" width="32" height="32">
              <circle cx="18" cy="18" r="17" stroke="#c8763a" strokeWidth="1.5"/>
              <path d="M11 25 C11 17 18 11 25 11 C25 19 18 25 11 25Z" fill="#c8763a" opacity="0.85"/>
              <circle cx="18" cy="18" r="3" fill="#1a2318"/>
            </svg>
            <span className="ar-brand-name">HastKalaHub</span>
            <span className="ar-brand-sep">·</span>
            <span className="ar-brand-sub">Artist Registration</span>
          </div>

          <h2 className="ar-title">Create Artist Account</h2>
          <p className="ar-subtitle">Join thousands of Indian craft artists selling on HastKalaHub</p>

          {/* Global messages */}
          {globalError   && <div className="ar-msg ar-msg--error">⚠ {globalError}</div>}
          {globalSuccess && <div className="ar-msg ar-msg--success">✓ {globalSuccess}</div>}

          <form className="ar-form" onSubmit={handleSubmit} noValidate>

            {/* ── Section: Personal Info ── */}
            <div className="ar-section-label">Personal Information</div>

            <div className="ar-row">
              <div className="ar-field">
                <label className="ar-label">Full Name <span className="ar-req">*</span></label>
                <input {...f("name")} type="text" placeholder="Riya Sharma" autoComplete="name" />
                {touched.name && errors.name && <span className="ar-err">{errors.name}</span>}
              </div>

              <div className="ar-field">
                <label className="ar-label">Phone Number <span className="ar-req">*</span></label>
                <input {...f("phone")} type="tel" placeholder="+91 98765 43210" />
                {touched.phone && errors.phone && <span className="ar-err">{errors.phone}</span>}
              </div>
            </div>

            <div className="ar-row">
              <div className="ar-field">
                <label className="ar-label">Email Address <span className="ar-req">*</span></label>
                <input {...f("email")} type="email" placeholder="yourname@email.com" autoComplete="email" />
                {touched.email && errors.email && <span className="ar-err">{errors.email}</span>}
              </div>

              <div className="ar-field">
                <label className="ar-label">Gender <span className="ar-req">*</span></label>
                <select {...f("gender")} className={`ar-input ar-select${touched.gender && errors.gender ? " ar-input--error" : ""}${touched.gender && !errors.gender ? " ar-input--ok" : ""}`}>
                  <option value="">Select gender…</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other / Prefer not to say</option>
                </select>
                {touched.gender && errors.gender && <span className="ar-err">{errors.gender}</span>}
              </div>
            </div>

            {/* ── Section: Craft Info ── */}
            <div className="ar-section-label">Craft Details</div>

            <div className="ar-row">
              <div className="ar-field">
                <label className="ar-label">Craft Speciality <span className="ar-req">*</span></label>
                <select {...f("craft")} className={`ar-input ar-select${touched.craft && errors.craft ? " ar-input--error" : ""}${touched.craft && !errors.craft ? " ar-input--ok" : ""}`}>
                  <option value="">Select your craft…</option>
                  {craftOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {touched.craft && errors.craft && <span className="ar-err">{errors.craft}</span>}
              </div>

              <div className="ar-field">
                <label className="ar-label">Years of Experience</label>
                <select
                  name="experience"
                  value={formData.experience}
                  onChange={handleChange}
                  className="ar-input ar-select"
                >
                  <option value="">Select experience…</option>
                  {["Less than 1 year","1–2 years","3–5 years","6–10 years","More than 10 years"]
                    .map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </div>
            </div>

            <div className="ar-row">
              <div className="ar-field ar-field--full">
                <label className="ar-label">Bio</label>
                <textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  className="ar-input ar-select"
                  rows={4}
                  placeholder="Tell buyers about your craft, style, and experience"
                />
              </div>
            </div>

            <div className="ar-row">
              <div className="ar-field">
                <label className="ar-label">Profile Image URL</label>
                <input {...f("profileImage")} type="text" placeholder="/images/products/artist.jpg or https://..." />
              </div>

              <div className="ar-field">
                <label className="ar-label">Portfolio Images</label>
                <input {...f("portfolioImages")} type="text" placeholder="comma-separated image URLs" />
              </div>
            </div>

            <div className="ar-row">
              <div className="ar-field">
                <label className="ar-label">Instagram</label>
                <input {...f("instagram")} type="text" placeholder="https://instagram.com/yourname" />
              </div>

              <div className="ar-field">
                <label className="ar-label">Website</label>
                <input {...f("website")} type="url" placeholder="https://yourstudio.com" />
              </div>
            </div>

            <div className="ar-row">
              <div className="ar-field ar-field--full">
                <label className="ar-label">WhatsApp Number</label>
                <input {...f("whatsapp")} type="tel" placeholder="10-digit WhatsApp number" />
              </div>
            </div>

            {/* ── Section: Security ── */}
            <div className="ar-section-label">Account Security</div>

            <div className="ar-row">
              <div className="ar-field">
                <label className="ar-label">Password <span className="ar-req">*</span></label>
                <div className="ar-pass-wrap">
                  <input
                    {...f("password")}
                    type={showPass ? "text" : "password"}
                    placeholder="Min. 6 characters"
                    autoComplete="new-password"
                    style={{ paddingRight: 40 }}
                  />
                  <button type="button" className="ar-eye" onClick={() => setShowPass(!showPass)}>
                    {showPass ? "🙈" : "👁"}
                  </button>
                </div>
                {touched.password && errors.password && <span className="ar-err">{errors.password}</span>}
                {formData.password && (
                  <div className="ar-strength">
                    <div className="ar-strength-bar">
                      {[1,2,3,4].map((i) => (
                        <div key={i} className={`ar-strength-seg ${pStr >= i ? STR_CLASS[pStr] : ""}`} />
                      ))}
                    </div>
                    <span className={`ar-strength-txt ${STR_CLASS[pStr]}`}>{STR_LABEL[pStr]}</span>
                  </div>
                )}
              </div>

              <div className="ar-field">
                <label className="ar-label">Confirm Password <span className="ar-req">*</span></label>
                <div className="ar-pass-wrap">
                  <input
                    {...f("confirmPassword")}
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    style={{ paddingRight: 40 }}
                  />
                  <button type="button" className="ar-eye" onClick={() => setShowConfirm(!showConfirm)}>
                    {showConfirm ? "🙈" : "👁"}
                  </button>
                </div>
                {touched.confirmPassword && errors.confirmPassword &&
                  <span className="ar-err">{errors.confirmPassword}</span>}
              </div>
            </div>

            {/* ── Section: Address ── */}
            <div className="ar-section-label">Address Details</div>

            <div className="ar-field ar-field--full">
              <label className="ar-label">Street Address <span className="ar-req">*</span></label>
              <input {...f("address")} type="text" placeholder="House / Flat No., Street, Area" />
              {touched.address && errors.address && <span className="ar-err">{errors.address}</span>}
            </div>

            <div className="ar-row ar-row--three">
              <div className="ar-field">
                <label className="ar-label">City <span className="ar-req">*</span></label>
                <input {...f("city")} type="text" placeholder="Jaipur" />
                {touched.city && errors.city && <span className="ar-err">{errors.city}</span>}
              </div>

              <div className="ar-field">
                <label className="ar-label">State <span className="ar-req">*</span></label>
                <select {...f("state")} className={`ar-input ar-select${touched.state && errors.state ? " ar-input--error" : ""}${touched.state && !errors.state ? " ar-input--ok" : ""}`}>
                  <option value="">Select state…</option>
                  {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {touched.state && errors.state && <span className="ar-err">{errors.state}</span>}
              </div>

              <div className="ar-field">
                <label className="ar-label">PIN Code <span className="ar-req">*</span></label>
                <input {...f("zip")} type="text" placeholder="302001" maxLength={6} />
                {touched.zip && errors.zip && <span className="ar-err">{errors.zip}</span>}
              </div>
            </div>

            {/* Submit */}
            <button className="ar-submit" type="submit" disabled={loading}>
              {loading ? "Creating Account…" : "Register as Artist →"}
            </button>

            <div className="ar-login-link">
              Already have an account?{" "}
              <Link to="/artist-login" className="ar-link">Sign In</Link>
            </div>

          </form>
        </div>

        {/* ── Right: Visual panel ── */}
        <div className="ar-visual-side">
          <div className="ar-visual-inner">
            <div className="ar-visual-icon">🏺</div>
            <h3 className="ar-visual-title">Sell Your Craft to India</h3>
            <p className="ar-visual-text">
              Join HastKalaHub and reach thousands of customers who love authentic handmade crafts.
            </p>
            <ul className="ar-perks">
              {[
                "✦  Free storefront setup",
                "✦  Reach buyers across India",
                "✦  Secure & fast payments",
                "✦  Dedicated artist support",
                "✦  Showcase your heritage craft",
              ].map((p) => <li key={p} className="ar-perk">{p}</li>)}
            </ul>
            <div className="ar-testimonial">
              <p className="ar-testimonial-text">
                "HastKalaHub changed my life. I now sell block prints across India from my village in Rajasthan."
              </p>
              <span className="ar-testimonial-author">— Sunita Devi, Block Print Artist</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}