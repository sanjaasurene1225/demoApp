import { useTheme } from "../contexts/ThemeContext";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      title={theme === "light" ? "Dark mode" : "Light mode"}
      className="
        flex h-12 w-12 shrink-0
        items-center justify-center
        rounded-xl border border-gray-200
        bg-white text-gray-700
        transition-colors duration-200
        hover:bg-gray-50
        focus:outline-none
        focus-visible:ring-2
        focus-visible:ring-blue-500
        dark:border-gray-700
        dark:bg-gray-900
        dark:text-gray-200
        dark:hover:bg-gray-800
      "
    >
      {theme === "light" ? (
        <span className="text-xl" aria-hidden="true">
          ☾
        </span>
      ) : (
        <span className="text-xl" aria-hidden="true">
          ☀
        </span>
      )}
    </button>
  );
}
