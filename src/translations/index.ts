import i18next from "i18next";
import detector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

import de from "./de.json";
import en from "./en.json";
import fr from "./fr.json";
import ja from "./ja.json";
import ru from "./ru.json";

export const languagesValues = [
  {
    value: "en-EN",
    label: "English",
  },
  {
    value: "fr-FR",
    label: "Français",
  },
  {
    value: "ja-JP",
    label: "日本語",
  },
  {
    value: "ru-RU",
    label: "Русский",
  },
  {
    value: "de-DE",
    label: "Deutsch",
  },
];

const resources = {
  en: {
    translation: en,
  },
  fr: {
    translation: fr,
  },
  ja: {
    translation: ja,
  },
  ru: {
    translation: ru,
  },
  de: {
    translation: de,
  },
};

i18next
  .use(detector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  });
