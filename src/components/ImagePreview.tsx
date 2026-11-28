import { useEffect, useState, useRef } from "react";

import { resizeImage } from "@/services/imageProcessor";
import { createThumbnail } from "@/services/createThumbnail";
import { imageStorage } from "@/services/imageStorage";

interface Props {
  file: File | null;
  onSaved: () => Promise<void>;
}

export default function ImagePreview({ file, onSaved }: Props) {
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);
  const [optimizedUrl, setOptimizedUrl] = useState<string | null>(null);

  const [originalWidth, setOriginalWidth] = useState<number | null>(null);
  const [originalHeight, setOriginalHeight] = useState<number | null>(null);

  const [optimizedWidth, setOptimizedWidth] = useState<number | null>(null);
  const [optimizedHeight, setOptimizedHeight] = useState<number | null>(null);

  const [optimizedSize, setOptimizedSize] = useState<number | null>(null);
  const [thumbnailSize, setThumbnailSize] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showLargeImage, setShowLargeImage] = useState(false);

  // Keep the latest callback without restarting image processing.
  const onSavedRef = useRef(onSaved);

  useEffect(() => {
    onSavedRef.current = onSaved;
  }, [onSaved]);

  useEffect(() => {
    if (!file) {
      setOriginalPreviewUrl(null);
      setOptimizedUrl(null);

      setOriginalWidth(null);
      setOriginalHeight(null);
      setOptimizedWidth(null);
      setOptimizedHeight(null);

      setOptimizedSize(null);
      setThumbnailSize(null);

      setLoading(false);
      setSaving(false);
      setError(null);
      setSuccess(null);
      setShowLargeImage(false);

      return;
    }

    let cancelled = false;

    const originalUrl = URL.createObjectURL(file);
    let optimizedObjectUrl: string | null = null;

    setOriginalPreviewUrl(originalUrl);
    setOptimizedUrl(null);

    setOriginalWidth(null);
    setOriginalHeight(null);
    setOptimizedWidth(null);
    setOptimizedHeight(null);

    setOptimizedSize(null);
    setThumbnailSize(null);

    setLoading(true);
    setSaving(true);
    setError(null);
    setSuccess(null);
    setShowLargeImage(false);

    const processImage = async () => {
      let recordId: number | undefined;

      try {
        // STEP 1: Save original BEFORE processing.
        const saved = await imageStorage.saveOriginal(file);

        if (cancelled) return;

        if (saved.duplicate) {
          setSuccess("This photo is already saved.");

          await onSavedRef.current();
          return;
        }

        recordId = saved.id;

        await onSaved();
        if (recordId === undefined) {
          throw new Error("Unable to save original photo.");
        }

        // STEP 2: Immediately refresh gallery.
        // Original is already safely stored in IndexedDB.
        await onSavedRef.current();

        if (cancelled) return;

        // STEP 3: Get original dimensions.
        const bitmap = await createImageBitmap(file);

        const originalW = bitmap.width;
        const originalH = bitmap.height;

        bitmap.close();

        if (cancelled) return;

        setOriginalWidth(originalW);
        setOriginalHeight(originalH);

        // STEP 4: Compress image.
        const optimized = await resizeImage(file, {
          maxSize: 1600,
          quality: 0.75,
          format: "image/webp",
          maxFileSizeKB: 500,
        });

        if (cancelled) return;

        // STEP 5: Get optimized dimensions.
        const optimizedBitmap = await createImageBitmap(optimized);

        const optimizedW = optimizedBitmap.width;
        const optimizedH = optimizedBitmap.height;

        optimizedBitmap.close();

        if (cancelled) return;

        // STEP 6: Generate thumbnail.
        const thumbnail = await createThumbnail(optimized, 400, 0.65, 50 * 1024);

        if (cancelled) return;

        // STEP 7: Update existing IndexedDB record.
        await imageStorage.updateProcessedImage(recordId, {
          optimized,
          thumbnail,
          originalWidth: originalW,
          originalHeight: originalH,
          optimizedWidth: optimizedW,
          optimizedHeight: optimizedH,
        });

        if (cancelled) return;

        // STEP 8: Update preview.
        optimizedObjectUrl = URL.createObjectURL(optimized);

        setOptimizedUrl(optimizedObjectUrl);

        setOptimizedWidth(optimizedW);
        setOptimizedHeight(optimizedH);

        setOptimizedSize(optimized.size);
        setThumbnailSize(thumbnail.size);

        setSuccess("Photo saved and processed successfully.");

        // Refresh gallery with optimized thumbnail.
        await onSavedRef.current();
      } catch (err) {
        if (cancelled) return;

        console.error("Image processing error:", err);

        // If original was already saved, preserve it.
        if (recordId !== undefined) {
          try {
            await imageStorage.markCompressionFailed(recordId);

            if (cancelled) return;

            setSuccess("Original photo saved. Compression failed; original will be uploaded.");

            await onSavedRef.current();
          } catch (storageError) {
            console.error("Could not update saved photo:", storageError);

            setError(
              "Photo processing failed. The original remains saved if the initial save succeeded.",
            );
          }
        } else {
          setError(err instanceof Error ? err.message : "Unable to save original photo.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setSaving(false);
        }
      }
    };

    void processImage();

    return () => {
      cancelled = true;

      URL.revokeObjectURL(originalUrl);

      if (optimizedObjectUrl) {
        URL.revokeObjectURL(optimizedObjectUrl);
      }
    };
  }, [file]);

  return (
    <div
      className="
        flex w-full min-w-0 flex-col
        items-center justify-center
        rounded-lg border-2 border-dashed
        border-gray-300 bg-white p-4
        dark:border-gray-700 dark:bg-gray-900
      "
    >
      {file ? (
        <div className="flex w-full max-w-md flex-col items-center gap-3">
          {/* Photo preview */}
          {(optimizedUrl || originalPreviewUrl) && (
            <button
              type="button"
              onClick={() => setShowLargeImage(true)}
              className="
                rounded-lg
                focus:outline-none
                focus:ring-2
                focus:ring-blue-500
              "
              title="View larger image"
            >
              <img
                src={optimizedUrl || originalPreviewUrl || ""}
                alt="Photo preview"
                className="
                  block max-h-[200px]
                  max-w-full rounded-lg
                  object-contain
                "
              />
            </button>
          )}

          {/* Image information */}
          <div className="w-full space-y-2">
            <p className="break-words text-sm font-medium text-gray-700 dark:text-gray-200">
              {file.name}
            </p>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Original size: {(file.size / 1024).toFixed(2)} KB
            </p>

            {originalWidth !== null && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Original dimensions: {originalWidth} × {originalHeight} px
              </p>
            )}

            {optimizedSize !== null && (
              <>
                <div className="border-t border-gray-200 dark:border-gray-700" />

                <p className="text-xs font-medium text-green-700 dark:text-green-400">
                  Optimized image
                </p>

                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Dimensions: {optimizedWidth} × {optimizedHeight} px
                </p>

                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Size: {(optimizedSize / 1024).toFixed(2)} KB
                </p>
              </>
            )}

            {thumbnailSize !== null && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Thumbnail: {(thumbnailSize / 1024).toFixed(2)} KB
              </p>
            )}

            {/* Processing status */}
            {saving && (
              <p className="text-xs text-blue-600 dark:text-blue-400">
                Protecting original photo in local storage...
              </p>
            )}

            {loading && (
              <p className="text-sm text-blue-600 dark:text-blue-400">Processing photo...</p>
            )}

            {success && <p className="text-sm text-green-600 dark:text-green-400">{success}</p>}

            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          </div>
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-gray-500 dark:text-gray-400">No image selected</p>
        </div>
      )}

      {/* Larger image preview */}
      {showLargeImage && (
        <div
          className="
            fixed inset-0 z-50
            flex items-center justify-center
            bg-black/80 p-4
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
