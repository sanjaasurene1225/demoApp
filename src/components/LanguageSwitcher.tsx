import { useTranslation } from "react-i18next";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  const currentLanguage = (i18n.resolvedLanguage || i18n.language).split("-")[0];

  const handleLanguageChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    const language = event.target.value;

    try {
      await i18n.changeLanguage(language);
      localStorage.setItem("language", language);
    } catch (error) {
      console.error("Language change error:", error);
    }
  };

  return (
    <select
      value={currentLanguage}
      onChange={handleLanguageChange}
      aria-label="Select language"
      className="
        cursor-pointer appearance-none
        rounded-lg border border-gray-200
        bg-white px-3 py-2
        text-sm text-gray-700
        outline-none transition-colors
        hover:bg-gray-50
        focus:ring-2 focus:ring-blue-500

        dark:border-gray-700
        dark:bg-gray-800
        dark:text-gray-200
        dark:hover:bg-gray-700
      "
    >
      <option value="en">🇬🇧 English</option>
      <option value="it">🇮🇹 Italiano</option>
      <option value="de">🇩🇪 Deutsch</option>
    </select>
  );
}
