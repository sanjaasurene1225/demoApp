import { useState, useEffect } from "react";
import { resizeImage } from "@/services/resizeImage";
import { createThumbnail } from "@/services/createThumbnail";

interface Props {
  file: File | null;
}

export default function ImagePreview({ file }: Props) {
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [optimizedUrl, setOptimizedUrl] = useState<string | null>(null);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);

  const [originalWidth, setOriginalWidth] = useState<number | null>(null);
  const [originalHeight, setOriginalHeight] = useState<number | null>(null);
  const [optimizedWidth, setOptimizedWidth] = useState<number | null>(null);
  const [optimizedHeight, setOptimizedHeight] = useState<number | null>(null);

  const [optimizedFile, setOptimizedFile] = useState<File | null>(null);
  const [thumbnailSize, setThumbnailSize] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLargeImage, setShowLargeImage] = useState(false);

  useEffect(() => {
    if (!file) {
      setThumbnailUrl(null);
      setOptimizedUrl(null);
      setOriginalPreviewUrl(null);
      setOriginalWidth(null);
      setOriginalHeight(null);
      setOptimizedWidth(null);
      setOptimizedHeight(null);
      setOptimizedFile(null);
      setThumbnailSize(null);
      setError(null);
      setLoading(false);
      setShowLargeImage(false);
      return;
    }

    let cancelled = false;

    const originalUrl = URL.createObjectURL(file);

    let thumbnailObjectUrl: string | null = null;
    let optimizedObjectUrl: string | null = null;

    setOriginalPreviewUrl(originalUrl);
    setThumbnailUrl(null);
    setOptimizedUrl(null);
    setOptimizedFile(null);
    setThumbnailSize(null);
    setOriginalWidth(null);
    setOriginalHeight(null);
    setOptimizedWidth(null);
    setOptimizedHeight(null);
    setError(null);
    setLoading(true);
    setShowLargeImage(false);

    const processImage = async () => {
      try {
        // Get original dimensions
        const bitmap = await createImageBitmap(file);

        const originalW = bitmap.width;
        const originalH = bitmap.height;

        bitmap.close();

        if (cancelled) return;

        setOriginalWidth(originalW);
        setOriginalHeight(originalH);

        // Resize original image
        const optimized = await resizeImage(file, {
          maxSize: 1600,
          quality: 0.75,
          format: "image/webp",
          maxFileSizeKB: 500,
        });

        if (cancelled) return;

        // Get optimized dimensions
        const optimizedBitmap = await createImageBitmap(optimized);

        const optimizedW = optimizedBitmap.width;
        const optimizedH = optimizedBitmap.height;

        optimizedBitmap.close();

        if (cancelled) return;

        // Generate thumbnail
        const thumbnailBlob = await createThumbnail(optimized, 400, 0.65, 50 * 1024);

        if (cancelled) return;

        // Generate object URLs
        optimizedObjectUrl = URL.createObjectURL(optimized);
        thumbnailObjectUrl = URL.createObjectURL(thumbnailBlob);

        setOptimizedUrl(optimizedObjectUrl);
        setThumbnailUrl(thumbnailObjectUrl);

        setOptimizedWidth(optimizedW);
        setOptimizedHeight(optimizedH);
        setOptimizedFile(optimized);
        setThumbnailSize(thumbnailBlob.size);
      } catch (err) {
        if (!cancelled) {
          console.error("Image processing error:", err);

          setError(err instanceof Error ? err.message : "Unable to process image.");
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

      URL.revokeObjectURL(originalUrl);

      if (thumbnailObjectUrl) {
        URL.revokeObjectURL(thumbnailObjectUrl);
      }

      if (optimizedObjectUrl) {
        URL.revokeObjectURL(optimizedObjectUrl);
      }
    };
  }, [file]);

  return (
    <div className="flex w-full min-w-0 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-4">
      {file ? (
        <div className="flex w-full max-w-md min-w-0 flex-col items-center gap-3">
          {/* Thumbnail / Immediate Preview */}
          {(thumbnailUrl || originalPreviewUrl) && (
            <button
              type="button"
              onClick={() => setShowLargeImage(true)}
              className="cursor-pointer rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              title="Click to view larger image"
            >
              <img
                src={thumbnailUrl || originalPreviewUrl || ""}
                alt="Photo preview"
                className="block max-h-[200px] max-w-full rounded-lg object-contain"
              />
            </button>
          )}

          {loading && <p className="text-sm text-blue-600">Processing image...</p>}

          {/* Image Information */}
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

                <p className="text-xs text-gray-500">Format: {optimizedFile.type} | Quality: 75</p>

                <div className="my-2 border-t border-gray-200" />

                <p className="text-xs font-medium text-green-700">Thumbnail</p>

                <p className="text-xs text-gray-500">Maximum dimension: 400 px</p>

                <p className="text-xs text-gray-500">
                  Size: {thumbnailSize !== null ? `${(thumbnailSize / 1024).toFixed(2)} KB` : "..."}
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

      {/* Larger Image Modal */}
      {showLargeImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowLargeImage(false)}
        >
          <button
            type="button"
            onClick={() => setShowLargeImage(false)}
            className="absolute right-5 top-5 text-3xl text-white"
            aria-label="Close image"
          >
            &times;
          </button>

          <img
            src={optimizedUrl || originalPreviewUrl || ""}
            alt="Larger photo"
            className="max-h-[90vh] max-w-[90vw] object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
