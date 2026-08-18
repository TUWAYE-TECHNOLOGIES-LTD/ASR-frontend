import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "../locales/en.json";
import lg from "../locales/lg.json";
import sw from "../locales/sw.json";

i18n.use(initReactI18next).init({
  lng: "en", // default; LanguageContext will call i18n.changeLanguage() after
             // reading the saved preference from AsyncStorage.
  fallbackLng: "en",

  resources: {
    en: { translation: en },
    lg: { translation: lg },
    sw: { translation: sw },
  },

  interpolation: {
    // React Native handles its own escaping; disable i18next's default
    // HTML-escaping so strings are returned as-is.
    escapeValue: false,
  },
});

export default i18n;
