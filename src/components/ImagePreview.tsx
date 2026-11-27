import { useState, useEffect } from "react";

import { resizeImage } from "@/services/imageProcessor";
import { createThumbnail } from "@/services/createThumbnail";
import type { StoredImage } from "@/db/imageDatabase";

interface Props {
  file: File | null;
  onSave: (data: StoredImage) => Promise<void>;
}

export default function ImagePreview({ file, onSave }: Props) {
  // Image preview URLs
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [optimizedUrl, setOptimizedUrl] = useState<string | null>(null);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);

  // Image dimensions
  const [originalWidth, setOriginalWidth] = useState<number | null>(null);
  const [originalHeight, setOriginalHeight] = useState<number | null>(null);

  const [optimizedWidth, setOptimizedWidth] = useState<number | null>(null);
  const [optimizedHeight, setOptimizedHeight] = useState<number | null>(null);

  // Processed image data
  const [optimizedFile, setOptimizedFile] = useState<File | null>(null);
  const [thumbnailBlob, setThumbnailBlob] = useState<Blob | null>(null);
  const [thumbnailSize, setThumbnailSize] = useState<number | null>(null);

  // UI states
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showLargeImage, setShowLargeImage] = useState(false);

  // Process uploaded image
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
      setThumbnailBlob(null);
      setThumbnailSize(null);

      setError(null);
      setSuccess(null);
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
    setThumbnailBlob(null);
    setThumbnailSize(null);

    setOriginalWidth(null);
    setOriginalHeight(null);
    setOptimizedWidth(null);
    setOptimizedHeight(null);

    setError(null);
    setSuccess(null);
    setLoading(true);
    setShowLargeImage(false);

    const processImage = async () => {
      try {
        // 1. Get original dimensions
        const bitmap = await createImageBitmap(file);

        const originalW = bitmap.width;
        const originalH = bitmap.height;

        bitmap.close();

        if (cancelled) return;

        setOriginalWidth(originalW);
        setOriginalHeight(originalH);

        // 2. Resize original image
        const optimized = await resizeImage(file, {
          maxSize: 1600,
          quality: 0.75,
          format: "image/webp",
          maxFileSizeKB: 500,
        });

        if (cancelled) return;

        // 3. Get optimized dimensions
        const optimizedBitmap = await createImageBitmap(optimized);

        const optimizedW = optimizedBitmap.width;
        const optimizedH = optimizedBitmap.height;

        optimizedBitmap.close();

        if (cancelled) return;

        // 4. Generate thumbnail
        const thumbnail = await createThumbnail(optimized, 400, 0.65, 50 * 1024);

        if (cancelled) return;

        // 5. Generate object URLs
        optimizedObjectUrl = URL.createObjectURL(optimized);
        thumbnailObjectUrl = URL.createObjectURL(thumbnail);

        // 6. Update states
        setOptimizedUrl(optimizedObjectUrl);
        setThumbnailUrl(thumbnailObjectUrl);

        setOptimizedWidth(optimizedW);
        setOptimizedHeight(optimizedH);

        setOptimizedFile(optimized);
        setThumbnailBlob(thumbnail);
        setThumbnailSize(thumbnail.size);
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

    // Cleanup object URLs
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

  // Save image to IndexedDB through parent callback
  const handleSave = async () => {
    if (
      !file ||
      !optimizedFile ||
      !thumbnailBlob ||
      originalWidth === null ||
      originalHeight === null ||
      optimizedWidth === null ||
      optimizedHeight === null
    ) {
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      await onSave({
        name: file.name,

        // Original image
        original: file,

        // Optimized WebP image
        optimized: optimizedFile,

        // Thumbnail
        thumbnail: thumbnailBlob,

        // Original dimensions
        originalWidth,
        originalHeight,

        // Optimized dimensions
        optimizedWidth,
        optimizedHeight,

        // File sizes
        originalSize: file.size,
        optimizedSize: optimizedFile.size,
        thumbnailSize: thumbnailBlob.size,

        createdAt: new Date(),
      });

      setSuccess("Image saved successfully!");
    } catch (err) {
      console.error("Image saving error:", err);

      setError(err instanceof Error ? err.message : "Unable to save image.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="
      flex w-full min-w-0 flex-col
      items-center justify-center
      rounded-lg border-2 border-dashed
      border-gray-300 bg-white p-4
      transition-colors duration-200
      dark:border-gray-700 dark:bg-gray-900
    "
    >
      {file ? (
        <div
          className="
          flex w-full max-w-md min-w-0
          flex-col items-center gap-3
        "
        >
          {/* Thumbnail / Immediate Preview */}
          {(thumbnailUrl || originalPreviewUrl) && (
            <button
              type="button"
              onClick={() => setShowLargeImage(true)}
              className="
                cursor-pointer rounded-lg
                focus:outline-none
                focus:ring-2 focus:ring-blue-500
                focus:ring-offset-2
                dark:focus:ring-offset-gray-900
              "
              title="Click to view larger image"
            >
              <img
                src={thumbnailUrl || originalPreviewUrl || ""}
                alt="Photo preview"
                className="
                  block max-h-[200px]
                  max-w-full rounded-lg
                  object-contain
                "
              />
            </button>
          )}

          {/* Processing */}
          {loading && (
            <p
              className="
              text-sm text-blue-600
              dark:text-blue-400
            "
            >
              Processing image...
            </p>
          )}

          {/* Image Information */}
          <div
            className="
            w-full min-w-0 space-y-1
          "
          >
            <p
              className="
              break-words text-sm font-medium
              text-gray-700 dark:text-gray-200
            "
            >
              {file.name}
            </p>

            <p
              className="
              text-xs text-gray-500
              dark:text-gray-400
            "
            >
              Original size: {(file.size / 1024).toFixed(2)} KB
            </p>

            <p
              className="
              text-xs text-gray-500
              dark:text-gray-400
            "
            >
              Original dimensions: {originalWidth ?? "..."} × {originalHeight ?? "..."} px
            </p>

            {/* Optimized Image Information */}
            {optimizedFile && (
              <>
                <div
                  className="
                  my-2 border-t
                  border-gray-200
                  dark:border-gray-700
                "
                />

                <p
                  className="
                  text-xs font-medium
                  text-green-700
                  dark:text-green-400
                "
                >
                  Optimized image
                </p>

                <p
                  className="
                  text-xs text-gray-500
                  dark:text-gray-400
                "
                >
                  Dimensions: {optimizedWidth} × {optimizedHeight} px
                </p>

                <p
                  className="
                  text-xs text-gray-500
                  dark:text-gray-400
                "
                >
                  Size: {(optimizedFile.size / 1024).toFixed(2)} KB
                </p>

                <p
                  className="
                  text-xs text-gray-500
                  dark:text-gray-400
                "
                >
                  Format: {optimizedFile.type} | Quality: 75
                </p>

                <div
                  className="
                  my-2 border-t
                  border-gray-200
                  dark:border-gray-700
                "
                />

                {/* Thumbnail Information */}
                <p
                  className="
                  text-xs font-medium
                  text-green-700
                  dark:text-green-400
                "
                >
                  Thumbnail
                </p>

                <p
                  className="
                  text-xs text-gray-500
                  dark:text-gray-400
                "
                >
                  Maximum dimension: 400 px
                </p>

                <p
                  className="
                  text-xs text-gray-500
                  dark:text-gray-400
                "
                >
                  Size: {thumbnailSize !== null ? `${(thumbnailSize / 1024).toFixed(2)} KB` : "..."}
                </p>
              </>
            )}

            {/* Error Message */}
            {error && (
              <p
                className="
                text-xs text-red-600
                dark:text-red-400
              "
              >
                {error}
              </p>
            )}

            {/* Success Message */}
            {success && (
              <p
                className="
                text-xs text-green-600
                dark:text-green-400
              "
              >
                {success}
              </p>
            )}
          </div>

          {/* Save to IndexedDB */}
          {optimizedFile && thumbnailBlob && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading}
              className="
                mt-3 rounded-lg
                bg-blue-600 px-5 py-2
                text-sm font-medium text-white
                transition-colors
                hover:bg-blue-700
                dark:bg-blue-500
                dark:hover:bg-blue-600
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {saving ? "Saving..." : "Save to IndexedDB"}
            </button>
          )}
        </div>
      ) : (
        <div className="py-12 text-center">
          <p
            className="
            text-gray-500 dark:text-gray-400
          "
          >
            Image Preview
          </p>

          <p
            className="
            text-sm text-gray-400
            dark:text-gray-500
          "
          >
            No image selected
          </p>
        </div>
      )}

      {/* Larger Image Modal */}
      {showLargeImage && (
        <div
          className="
            fixed inset-0 z-50
            flex items-center justify-center
            bg-black/80 p-4
            backdrop-blur-sm
          "
          onClick={() => setShowLargeImage(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >
          <button
            type="button"
            onClick={() => setShowLargeImage(false)}
            className="
              absolute right-5 top-5
              text-3xl text-white
              transition-colors
              hover:text-gray-300
            "
            aria-label="Close image"
          >
            &times;
          </button>

          <img
            src={optimizedUrl || originalPreviewUrl || ""}
            alt="Larger photo"
            className="
              max-h-[90vh]
              max-w-[90vw]
              rounded-lg
              object-contain
            "
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
