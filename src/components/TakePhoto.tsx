import { Camera } from "lucide-react";
import React from "react";

interface Props {
  onImageSelect: (file: File) => void;
}

export default function TakePhoto({ onImageSelect }: Props) {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) {
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        alert("File size exceeds the 5MB limit.");
        return;
      }

      const allowedTypes = ["image/jpeg", "image/png"];
      if (!allowedTypes.includes(file.type)) {
        alert("Only JPG and PNG files are allowed.");
        return;
      }

      try {
        onImageSelect(file);
      } catch (error) {
        console.error("Error selecting photo:", error);
        alert("An error occurred while selecting the photo.");
      }
    }

    // Allow selecting the same image again
    event.target.value = "";
  };

  return (
    <div className="w-full">
      <label
        htmlFor="take-photo"
        className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-white p-4 transition-colors hover:border-blue-400 hover:bg-blue-50"
      >
        <span className="text-3xl">
          <Camera />
        </span>

        <span className="text-sm font-medium text-gray-700">Take photo</span>

        <span className="text-xs text-gray-500">Click to take a photo</span>
      </label>

      <input
        type="file"
        id="take-photo"
        name="photo"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={handleChange}
        aria-label="Take a photo using your device camera"
      />
    </div>
  );
}
