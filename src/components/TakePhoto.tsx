import { Camera } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";

interface Props {
  onImageSelect: (file: File) => void;
}

export default function TakePhoto({ onImageSelect }: Props) {
  const { t } = useTranslation();

  // Detect Chrome running on iOS
  const isChromeOnIOS = (() => {
    const ua = navigator.userAgent;

    const isIOS =
      /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    const isChrome = /CriOS/i.test(ua);

    return isIOS && isChrome;
  })();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) {
      const maxSize = 5 * 1024 * 1024;

      if (file.size > maxSize) {
        alert(t("image.errors.fileTooLarge"));
        event.target.value = "";
        return;
      }

      const allowedTypes = ["image/jpeg", "image/png"];

      if (!allowedTypes.includes(file.type)) {
        alert(t("image.errors.invalidFormat"));
        event.target.value = "";
        return;
      }

      try {
        onImageSelect(file);
      } catch (error) {
        console.error("Error selecting photo:", error);
        alert(t("image.errors.selectFailed"));
      }
    }

    // Allow selecting the same image again
    event.target.value = "";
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

        <span className="text-xs text-center text-gray-500 dark:text-gray-400">
          {t("image.useCamera")}
        </span>
      </label>

      <input
        type="file"
        id="take-photo"
        name="photo"
        accept="image/jpeg,image/png"
        capture={isChromeOnIOS ? undefined : "environment"}
        className="sr-only"
        onChange={handleChange}
        aria-label={t("image.takePhoto")}
      />
    </div>
  );
}
