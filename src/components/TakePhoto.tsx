import { Camera } from "lucide-react";
import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  onImageSelect: (file: File) => void;
}

// Chrome on iOS ignores/handles the capture attribute differently, so it is left out there.
const isChromeOnIOS = (() => {
  const ua = navigator.userAgent;

  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  return isIOS && /CriOS/i.test(ua);
})();

export default function TakePhoto({ onImageSelect }: Props) {
  const { t } = useTranslation();

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];

    if (file) {
      if (file.type && !file.type.startsWith("image/")) {
        alert(t("image.errors.invalidFormat"));
      } else {
        onImageSelect(file);
      }
    }

    // Allow selecting the same image again
    input.value = "";
  };

  return (
    <div className="w-full">
      <label
        htmlFor="take-photo"
        className="
          flex h-full w-full cursor-pointer
          flex-col items-center justify-center
          gap-2 rounded-lg
          border-2 border-dashed
          border-gray-300 bg-white p-4
          transition-all duration-200
          hover:border-blue-400
          hover:bg-blue-50
          dark:border-gray-700
          dark:bg-gray-800
          dark:hover:border-blue-500
          dark:hover:bg-gray-700
          focus-within:ring-2
          focus-within:ring-blue-500
          focus-within:ring-offset-2
          dark:focus-within:ring-offset-gray-900
        "
      >
        <span className="flex items-center justify-center text-gray-700 dark:text-gray-200">
          <Camera size={28} strokeWidth={1.8} />
        </span>

        <span className="text-sm font-medium text-gray-800 dark:text-gray-100">
          {t("image.takePhoto")}
        </span>

        <span className="text-center text-xs text-gray-500 dark:text-gray-400">
          {t("image.useCamera")}
        </span>

        <input
          type="file"
          id="take-photo"
          name="photo"
          accept="image/*"
          capture={isChromeOnIOS ? undefined : "environment"}
          className="sr-only"
          onChange={handleChange}
        />
      </label>
    </div>
  );
}
