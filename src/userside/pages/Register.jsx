import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authAPI } from "../../api";
import Button from "../../components/ui/Button";
import FormField from "../../components/ui/FormField";
import "../styles/Register.css";

const INITIAL_FORM = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
  gender: "",
  address: "",
  city: "",
  state: "",
  zip: "",
};

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

function Register() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const passwordStrength = useMemo(() => {
    const pwd = formData.password;
    if (!pwd) return { label: "", width: "0%", className: "" };

    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^a-zA-Z0-9]/.test(pwd)) score += 1;

    const strengthMap = [
      { label: "", width: "0%", className: "" },
      { label: "Weak", width: "25%", className: "str-weak" },
      { label: "Fair", width: "50%", className: "str-fair" },
      { label: "Good", width: "75%", className: "str-good" },
      { label: "Strong", width: "100%", className: "str-strong" },
    ];

    return strengthMap[Math.min(score, 4)];
  }, [formData.password]);

  const validationRules = {
    name: (value) => {
      if (!value.trim()) return t("register.nameRequired", "Full name is required");
        if (value.trim().length < 3) return t("register.nameMin", "Minimum 3 characters required");
        if (/[0-9]/.test(value)) return t("register.nameNoNumbers", "Name cannot contain numbers");
      return "";
    },
    email: (value) => {
        if (!value.trim()) return t("register.emailRequired", "Email is required");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return t("register.emailInvalid", "Invalid email format");
      return "";
    },
    password: (value) => {
        if (!value) return t("register.passwordRequired", "Password is required");
        if (value.length < 8) return t("register.passwordMin", "Minimum 8 characters required");
        if (!/[a-z]/.test(value)) return t("register.passwordLower", "Add at least 1 lowercase letter");
        if (!/[A-Z]/.test(value)) return t("register.passwordUpper", "Add at least 1 uppercase letter");
        if (!/[0-9]/.test(value)) return t("register.passwordNumber", "Add at least 1 number");
      return "";
    },
    confirmPassword: (value, form) => {
        if (!value) return t("register.confirmRequired", "Confirm password is required");
        if (value !== form.password) return t("register.passwordMismatch", "Passwords do not match");
      return "";
    },
    phone: (value) => {
        if (!value) return t("register.phoneRequired", "Phone number is required");
        if (!/^\d{10}$/.test(value.replace(/\D/g, ""))) return t("register.phoneDigits", "Must be 10 digits");
      return "";
    },
      gender: (value) => (!value ? t("register.selectGender", "Select gender") : ""),
    address: (value) => {
        if (!value.trim()) return t("register.addressRequired", "Address is required");
        if (value.trim().length < 5) return t("register.addressComplete", "Please enter a complete address");
      return "";
    },
    city: (value) => {
        if (!value.trim()) return t("register.cityRequired", "City is required");
      return "";
    },
      state: (value) => (!value ? t("register.selectState", "Select state") : ""),
    zip: (value) => {
        if (!value.trim()) return t("register.pinRequired", "PIN code is required");
        if (!/^\d{6}$/.test(value.replace(/\D/g, ""))) return t("register.pinDigits", "PIN code must be exactly 6 digits");
      return "";
    },
  };

  const validateField = (name, value, form = formData) => {
    const validator = validationRules[name];
    return validator ? validator(value, form) : "";
  };

  const validateForm = () => {
    const nextErrors = Object.keys(INITIAL_FORM).reduce((acc, key) => {
      acc[key] = validateField(key, formData[key], formData);
      return acc;
    }, {});

    setErrors(nextErrors);
    return Object.values(nextErrors).every((error) => !error);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    let nextValue = value;

    if (name === "phone") {
      nextValue = value.replace(/\D/g, "").slice(0, 10);
    }
    if (name === "zip") {
      nextValue = value.replace(/\D/g, "").slice(0, 6);
    }
    if (name === "name") {
      nextValue = value.replace(/[0-9]/g, "");
    }

    setFormData((prev) => ({ ...prev, [name]: nextValue }));

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, nextValue, { ...formData, [name]: nextValue }),
      }));
    }

    if (serverError) setServerError("");
    if (successMessage) setSuccessMessage("");
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value, formData) }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const allTouched = Object.keys(INITIAL_FORM).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);

    if (!validateForm()) {
      setServerError(t("register.fixErrors", "Please fix the errors highlighted below."));
      return;
    }

    setLoading(true);
    try {
      const normalizedEmail = formData.email.trim().toLowerCase();
      const emailCheck = await authAPI.checkEmailAvailability(normalizedEmail);
      if (!emailCheck.data?.available) {
        setErrors((prev) => ({ ...prev, email: t("register.emailExists", "Email already exists") }));
        setTouched((prev) => ({ ...prev, email: true }));
        setServerError(t("register.emailExistsHint", "Email already exists. Please use a different email."));
        setLoading(false);
        return;
      }

      const payload = {
        ...formData,
        name: formData.name.trim(),
        email: normalizedEmail,
        phone: formData.phone.replace(/\D/g, ""),
        address: formData.address.trim(),
        city: formData.city.trim(),
        zip: formData.zip.replace(/\D/g, ""),
        role: "user",
      };

      const { data } = await authAPI.register(payload);
      const responseMessage = data?.message || t("register.success", "Registration successful.");
      const requiresOtp = /otp|verify/i.test(responseMessage);

      setSuccessMessage(
        requiresOtp
          ? t("register.redirectVerify", "Registration successful. Redirecting to email verification...")
          : t("register.redirectLogin", "Registration successful. Redirecting to login...")
      );

      setTimeout(() => {
        if (requiresOtp) {
          navigate("/verify-otp", {
            replace: true,
            state: { email: payload.email, role: "user" },
          });
          return;
        }
        navigate("/login", { replace: true });
      }, 800);
    } catch (error) {
      setServerError(error.response?.data?.message || t("register.failed", "Registration failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const fieldError = (field) => (touched[field] && errors[field] ? errors[field] : "");

  return (
    <div className="register-page">
      <div className="register-container">
        <div className="register-card">
          <div className="register-header">
            <h1>{t("register.title", "Create Account")}</h1>
            <p className="subtitle">{t("register.subtitle", "Join HastKalaHub Community")}</p>
          </div>

          {serverError && (
            <div className="alert alert-error">
              <span>❌</span> {serverError}
            </div>
          )}

          {successMessage && (
            <div className="alert alert-success">
              <span>✅</span> {successMessage}
            </div>
          )}

          <form className="register-form" onSubmit={handleSubmit} noValidate>
            <FormField label={t("register.fullName", "Full name")} error={fieldError("name")}>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                className={fieldError("name") ? "error-input" : ""}
              />
            </FormField>

            <FormField label={t("register.email", "Email address")} error={fieldError("email")}>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                className={fieldError("email") ? "error-input" : ""}
              />
            </FormField>

            <div className="form-row">
              <FormField label={t("register.password", "Password")} error={fieldError("password")}>
                <div className="password-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={fieldError("password") ? "error-input" : ""}
                  />
                  <button type="button" className="eye-btn" onClick={() => setShowPassword((prev) => !prev)}>
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              </FormField>

              <FormField label={t("register.confirmPassword", "Confirm password")} error={fieldError("confirmPassword")}>
                <div className="password-wrap">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={fieldError("confirmPassword") ? "error-input" : ""}
                  />
                  <button type="button" className="eye-btn" onClick={() => setShowConfirmPassword((prev) => !prev)}>
                    {showConfirmPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              </FormField>
            </div>

            <div className="strength-meter">
              <div className={`strength-bar ${passwordStrength.className}`} style={{ width: passwordStrength.width }} />
              <span className="strength-label">{passwordStrength.label}</span>
            </div>

            <div className="form-row">
              <FormField label={t("register.phone", "Phone number")} error={fieldError("phone")}>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={fieldError("phone") ? "error-input" : ""}
                />
              </FormField>

              <FormField label={t("register.gender", "Gender")} error={fieldError("gender")}>
                <select name="gender" value={formData.gender} onChange={handleChange} onBlur={handleBlur} className={fieldError("gender") ? "error-input" : ""}>
                  <option value="">{t("register.selectGender", "Select gender")}</option>
                  <option value="male">{t("register.male", "Male")}</option>
                  <option value="female">{t("register.female", "Female")}</option>
                  <option value="other">{t("register.other", "Other")}</option>
                </select>
              </FormField>
            </div>

            <FormField label={t("register.address", "Address")} error={fieldError("address")}>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                onBlur={handleBlur}
                className={fieldError("address") ? "error-input" : ""}
              />
            </FormField>

            <div className="form-row">
              <FormField label={t("register.city", "City")} error={fieldError("city")}>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={fieldError("city") ? "error-input" : ""}
                />
              </FormField>

              <FormField label={t("register.state", "State")} error={fieldError("state")}>
                <select name="state" value={formData.state} onChange={handleChange} onBlur={handleBlur} className={fieldError("state") ? "error-input" : ""}>
                  <option value="">{t("register.selectState", "Select state")}</option>
                  {STATES.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label={t("register.pin", "PIN code")} error={fieldError("zip")}>
              <input
                type="text"
                name="zip"
                value={formData.zip}
                onChange={handleChange}
                onBlur={handleBlur}
                className={fieldError("zip") ? "error-input" : ""}
                maxLength="6"
              />
            </FormField>

            <Button className="register-submit" type="submit" disabled={loading}>
              {loading ? t("register.creating", "Creating account...") : t("register.register", "Register")}
            </Button>
          </form>

          <div className="register-footer">
            <span>{t("register.haveAccount", "Already have an account?")}</span> <Link to="/login">{t("register.login", "Login")}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
