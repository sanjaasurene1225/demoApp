import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enTranslation from "./locales/en/translation.json";
import itTranslation from "./locales/it/translation.json";
import deTranslation from "./locales/de/translation.json";

i18n.use(initReactI18next).init({
  resources: {
    en: {
      translation: enTranslation,
    },
    it: {
      translation: itTranslation,
    },
    de: {
      translation: deTranslation,
    },
  },

  lng: localStorage.getItem("language") || "en",
  fallbackLng: "en",

  supportedLngs: ["en", "it", "de"],

  interpolation: {
    escapeValue: false,
  },

  react: {
    useSuspense: false,
  },
});

export default i18n;
