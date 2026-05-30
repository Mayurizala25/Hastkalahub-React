import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import i18n from "../i18n";

const LanguageContext = createContext(undefined);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => localStorage.getItem("lang") || localStorage.getItem("hk-lang") || "en");

  useEffect(() => {
    localStorage.setItem("lang", language);
    localStorage.setItem("hk-lang", language);

    if (i18n.language !== language) {
      i18n.changeLanguage(language);
    }
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === "en" ? "gu" : "en"));
  };

  const t = (key, fallback) => i18n.t(key, fallback ? { defaultValue: fallback } : undefined);

  const value = useMemo(() => ({ language, toggleLanguage, t }), [language]);

  return React.createElement(LanguageContext.Provider, { value }, children);
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};

export default LanguageContext;