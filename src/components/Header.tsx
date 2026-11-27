import { useTranslation } from "react-i18next";
import { Wifi } from "lucide-react";

import ThemeToggle from "./ThemeToggle";
import LanguageSwitcher from "./LanguageSwitcher";

interface HeaderProps {
  isOnline: boolean;
}

const controlClass = `
  flex h-12 w-12 shrink-0
  items-center justify-center
  rounded-xl border
  border-gray-200
  bg-white
  transition-colors duration-200
  hover:bg-gray-50
  dark:border-gray-700
  dark:bg-gray-900
  dark:hover:bg-gray-800
`;

export default function Header({ isOnline }: HeaderProps) {
  const { t } = useTranslation();

  return (
    <header
      className="
        sticky top-0 z-50
        w-full border-b
        border-gray-200 bg-white
        transition-colors duration-200
        dark:border-gray-800 dark:bg-gray-950
      "
    >
      <div
        className="
          mx-auto flex max-w-7xl
          min-h-[72px] items-center
          justify-between gap-4
          px-4 sm:px-6 lg:px-8
        "
      >
        {/* Application Name */}
        <h1
          className="
          truncate text-lg font-semibold
          tracking-tight text-gray-900
          dark:text-white
        "
        >
          {t("app.title")}
        </h1>

        {/* Header Controls */}
        <div className="flex items-center gap-3">
          {/* Connection Status */}
          <div
            className={controlClass}
            title={isOnline ? t("app.online") : t("app.offline")}
            role="status"
            aria-label={isOnline ? t("app.online") : t("app.offline")}
          >
            <Wifi size={20} className={isOnline ? "text-green-500" : "text-red-500"} />
          </div>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Language Switcher */}
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
