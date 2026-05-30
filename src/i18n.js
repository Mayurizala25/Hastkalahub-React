import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import gu from "./locales/gu.json";

const savedLang = localStorage.getItem("lang") || localStorage.getItem("hk-lang") || "en";

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    gu: { translation: gu }
  },
  lng: savedLang,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false
  }
});

i18n.on("languageChanged", (lng) => {
  localStorage.setItem("lang", lng);
  localStorage.setItem("hk-lang", lng);
});

export default i18n;