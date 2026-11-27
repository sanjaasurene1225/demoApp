import { useTranslation } from "react-i18next";
import type { ChangeEvent } from "react";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  const currentLanguage = (i18n.resolvedLanguage || i18n.language).split("-")[0];

  const flags: Record<string, string> = {
    en: "🇬🇧",
    it: "🇮🇹",
    de: "🇩🇪",
  };

  const handleLanguageChange = async (event: ChangeEvent<HTMLSelectElement>) => {
    const language = event.target.value;

    try {
      await i18n.changeLanguage(language);
      localStorage.setItem("language", language);
    } catch (error) {
      console.error("Language change error:", error);
    }
  };

  return (
    <div
      className="
        relative flex h-12 w-12 shrink-0
        items-center justify-center
        rounded-xl border border-gray-200
        bg-white text-gray-700
        transition-colors duration-200
        hover:bg-gray-50
        focus-within:ring-2
        focus-within:ring-blue-500
        dark:border-gray-700
        dark:bg-gray-900
        dark:text-gray-200
        dark:hover:bg-gray-800
      "
    >
      {/* Current Language Flag */}
      <span className="text-xl pointer-events-none" aria-hidden="true">
        {flags[currentLanguage] || "🌐"}
      </span>

      {/* Native Language Dropdown */}
      <select
        value={currentLanguage}
        onChange={handleLanguageChange}
        aria-label="Select language"
        title="Select language"
        className="
          absolute inset-0
          h-full w-full
          cursor-pointer
          opacity-0
        "
      >
        <option value="en">🇬🇧 English</option>
        <option value="it">🇮🇹 Italiano</option>
        <option value="de">🇩🇪 Deutsch</option>
      </select>
    </div>
  );
}
