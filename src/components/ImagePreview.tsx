import React, { useState, useEffect } from "react";

interface Props {
  file: File | null;
}

export default function ImagePreview({ file }: Props) {
  const [url, setURL] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setURL(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    setURL(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return (
    <div className="flex h-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-4">
      {file ? (
        <div>
          <img src={url} alt="ImagePreview" />
          <p className="text-sm font-medium text-gray-700">{file.name}</p>

          <p className="text-xs text-gray-500">Size: {file.size}</p>
        </div>
      ) : (
        <div className="text-center">
          <p className="text-gray-500">Image Preview</p>
          <p className="text-sm text-gray-400">No image selected</p>
        </div>
      )}
    </div>
  );
}
