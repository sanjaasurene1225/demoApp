import { Upload } from "lucide-react";

interface PhotoUploadProps {
  onImageSelect: (file: File) => void;
}

export default function PhotoUpload({ onImageSelect }: PhotoUploadProps) {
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
        console.error("Error selecting image:", error);
        alert("An error occurred while selecting the image.");
      }
    }
  };

  return (
    <div className="w-full">
      <label
        htmlFor="file"
        className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-white p-4 transition-colors hover:border-blue-400 hover:bg-blue-50"
      >
        <span className="text-3xl">
          <Upload />
        </span>

        <span className="text-sm font-medium text-gray-700">Upload photo</span>
        <span className="text-xs text-gray-500">Click to select an image</span>
      </label>

      <input
        type="file"
        id="file"
        name="file"
        accept="image/*"
        className="sr-only"
        onChange={handleChange}
        aria-label="Upload an image file"
      />
    </div>
  );
}
