import { useState, useEffect } from "react";
import { resizeImage } from "@/utils/resizeImage";

interface Props {
  file: File | null;
}

export default function ImagePreview({ file }: Props) {
  const [url, setURL] = useState<string | null>(null);
  const [originalWidth, setOriginalWidth] = useState<number | null>(null);
  const [originalHeight, setOriginalHeight] = useState<number | null>(null);
  const [optimizedWidth, setOptimizedWidth] = useState<number | null>(null);
  const [optimizedHeight, setOptimizedHeight] = useState<number | null>(null);
  const [optimizedFile, setOptimizedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setURL(null);
      setOriginalWidth(null);
      setOriginalHeight(null);
      setOptimizedWidth(null);
      setOptimizedHeight(null);
      setOptimizedFile(null);
      setError(null);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    const processImage = async () => {
      setLoading(true);
      setError(null);
      setURL(null);
      setOptimizedFile(null);

      try {
        const bitmap = await createImageBitmap(file, {
          imageOrientation: "from-image",
        });

        const originalW = bitmap.width;
        const originalH = bitmap.height;
        bitmap.close();

        if (cancelled) return;

        setOriginalWidth(originalW);
        setOriginalHeight(originalH);

        const result = await resizeImage(file, {
          maxSize: 1600,
          quality: 0.75,
          format: "image/webp",
          maxFileSizeKB: 500,
        });

        if (cancelled) return;

        const optimizedBitmap = await createImageBitmap(result, {
          imageOrientation: "from-image",
        });

        const optimizedW = optimizedBitmap.width;
        const optimizedH = optimizedBitmap.height;
        optimizedBitmap.close();

        if (cancelled) return;

        objectUrl = URL.createObjectURL(result);

        setURL(objectUrl);
        setOptimizedWidth(optimizedW);
        setOptimizedHeight(optimizedH);
        setOptimizedFile(result);
      } catch (err) {
        if (!cancelled) {
          console.error("Image processing error:", err);
          setError("Unable to process image.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    processImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [file]);

  return (
    <div
      className="
      flex
      w-full
      min-w-0
      flex-col
      items-center
      justify-center
      rounded-lg
      border-2
      border-dashed
      border-gray-300
      p-4
    "
    >
      {file ? (
        <div
          className="
          flex
          w-full
          max-w-md
          min-w-0
          flex-col
          items-center
          justify-center
          gap-3
        "
        >
          {url ? (
            <img
              src={url}
              alt="Optimized image preview"
              className="
                block
                max-h-[200px]
                max-w-full
                object-contain
              "
            />
          ) : (
            <p className="text-center text-sm text-gray-500">
              {loading ? "Processing image..." : "No preview available"}
            </p>
          )}

          <div className="w-full min-w-0 space-y-1">
            <p className="break-words text-sm font-medium text-gray-700">{file.name}</p>

            <p className="text-xs text-gray-500">
              Original size: {(file.size / 1024).toFixed(2)} KB
            </p>

            <p className="text-xs text-gray-500">
              Original dimensions: {originalWidth ?? "..."} × {originalHeight ?? "..."} px
            </p>

            {optimizedFile && (
              <>
                <div className="my-2 border-t border-gray-200" />

                <p className="text-xs font-medium text-green-700">Optimized image</p>

                <p className="text-xs text-gray-500">
                  Dimensions: {optimizedWidth} × {optimizedHeight} px
                </p>

                <p className="text-xs text-gray-500">
                  Size: {(optimizedFile.size / 1024).toFixed(2)} KB
                </p>

                <p className="text-xs text-gray-500">Format: WebP | Quality: 75</p>

                <p className="text-xs text-green-700">
                  Size reduction: {((1 - optimizedFile.size / file.size) * 100).toFixed(2)}%
                </p>
              </>
            )}

            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-gray-500">Image Preview</p>
          <p className="text-sm text-gray-400">No image selected</p>
        </div>
      )}
    </div>
  );
}
