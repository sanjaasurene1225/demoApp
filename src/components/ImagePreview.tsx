// import { useEffect, useRef, useState } from "react";

// import { resizeImage } from "@/services/imageProcessor";
// import { createThumbnail } from "@/services/createThumbnail";
// import { imageStorage } from "@/services/imageStorage";

// interface Props {
//   file: File | null;
//   onSaved: () => Promise<void>;
// }

// export default function ImagePreview({ file, onSaved }: Props) {
//   const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);
//   const [optimizedUrl, setOptimizedUrl] = useState<string | null>(null);

//   const [originalWidth, setOriginalWidth] = useState<number | null>(null);
//   const [originalHeight, setOriginalHeight] = useState<number | null>(null);
//   const [optimizedWidth, setOptimizedWidth] = useState<number | null>(null);
//   const [optimizedHeight, setOptimizedHeight] = useState<number | null>(null);

//   const [optimizedSize, setOptimizedSize] = useState<number | null>(null);
//   const [thumbnailSize, setThumbnailSize] = useState<number | null>(null);

//   const [loading, setLoading] = useState(false);
//   const [saving, setSaving] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [success, setSuccess] = useState<string | null>(null);
//   const [showLargeImage, setShowLargeImage] = useState(false);

//   const onSavedRef = useRef(onSaved);

//   // Prevent duplicate processing of the same File object.
//   const processingFileRef = useRef<File | null>(null);

//   useEffect(() => {
//     onSavedRef.current = onSaved;
//   }, [onSaved]);

//   useEffect(() => {
//     if (!file) return;

//     // Avoid processing the same selected file twice.
//     if (processingFileRef.current === file) return;

//     processingFileRef.current = file;

//     let cancelled = false;
//     let originalUrl: string | null = null;
//     let optimizedObjectUrl: string | null = null;

//     const processImage = async () => {
//       let recordId: number | undefined;

//       setLoading(true);
//       setSaving(true);
//       setError(null);
//       setSuccess(null);
//       setShowLargeImage(false);

//       setOriginalPreviewUrl(null);
//       setOptimizedUrl(null);

//       setOriginalWidth(null);
//       setOriginalHeight(null);
//       setOptimizedWidth(null);
//       setOptimizedHeight(null);

//       setOptimizedSize(null);
//       setThumbnailSize(null);

//       try {
//         console.log("STEP 1: Saving original");

//         // Save original before any image processing.
//         const saved = await imageStorage.saveOriginal(file);

//         if (saved.duplicate) {
//           console.log("Duplicate image:", saved.id);

//           if (!cancelled) {
//             setSuccess("This photo is already saved.");
//           }

//           return;
//         }

//         if (saved.id === undefined) {
//           throw new Error("Unable to save original photo.");
//         }

//         recordId = saved.id;

//         if (cancelled) return;

//         console.log("STEP 2: Original saved", recordId);

//         originalUrl = URL.createObjectURL(file);
//         setOriginalPreviewUrl(originalUrl);

//         // Read original dimensions.
//         const bitmap = await createImageBitmap(file);

//         const originalW = bitmap.width;
//         const originalH = bitmap.height;

//         bitmap.close();

//         if (cancelled) return;

//         setOriginalWidth(originalW);
//         setOriginalHeight(originalH);

//         console.log("STEP 3: Original dimensions", originalW, originalH);

//         // Compress main image.
//         const optimized = await resizeImage(file, {
//           maxSize: 1600,
//           quality: 0.75,
//           format: "image/webp",
//           maxFileSizeKB: 500,
//         });

//         if (cancelled) return;

//         console.log("STEP 4: Compression completed", optimized.size);

//         // Read optimized dimensions.
//         const optimizedBitmap = await createImageBitmap(optimized);

//         const optimizedW = optimizedBitmap.width;
//         const optimizedH = optimizedBitmap.height;

//         optimizedBitmap.close();

//         if (cancelled) return;

//         // Generate thumbnail.
//         const thumbnail = await createThumbnail(optimized, 400, 0.65, 50 * 1024);

//         if (cancelled) return;

//         console.log("STEP 5: Thumbnail completed", thumbnail.size);

//         // Save processed images in IndexedDB.
//         await imageStorage.updateProcessedImage(recordId, {
//           optimized,
//           thumbnail,
//           originalWidth: originalW,
//           originalHeight: originalH,
//           optimizedWidth: optimizedW,
//           optimizedHeight: optimizedH,
//         });

//         if (cancelled) return;

//         console.log("STEP 6: Processing saved successfully");

//         optimizedObjectUrl = URL.createObjectURL(optimized);

//         setOptimizedUrl(optimizedObjectUrl);

//         setOptimizedWidth(optimizedW);
//         setOptimizedHeight(optimizedH);

//         setOptimizedSize(optimized.size);
//         setThumbnailSize(thumbnail.size);

//         setSuccess("Photo saved and processed successfully.");
//       } catch (err) {
//         console.error("Image processing error:", err);

//         // Keep the original if compression or thumbnail creation fails.
//         if (recordId !== undefined) {
//           try {
//             await imageStorage.markCompressionFailed(recordId);

//             console.log("Original preserved for upload.");

//             if (!cancelled) {
//               setSuccess("Original photo saved. Processing failed; original will be uploaded.");
//             }
//           } catch (storageError) {
//             console.error("Storage fallback failed:", storageError);

//             if (!cancelled) {
//               setError("Could not update image storage.");
//             }
//           }
//         } else if (!cancelled) {
//           setError(err instanceof Error ? err.message : "Unable to save original photo.");
//         }
//       } finally {
//         if (!cancelled) {
//           setLoading(false);
//           setSaving(false);

//           // Refresh gallery and start pending uploads.
//           await onSavedRef.current();
//         }
//       }
//     };

//     void processImage();

//     return () => {
//       cancelled = true;

//       if (originalUrl) {
//         URL.revokeObjectURL(originalUrl);
//       }

//       if (optimizedObjectUrl) {
//         URL.revokeObjectURL(optimizedObjectUrl);
//       }
//     };
//   }, [file]);

//   return (
//     <div className="flex w-full min-w-0 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
//       {file ? (
//         <div className="flex w-full max-w-md flex-col items-center gap-3">
//           {(optimizedUrl || originalPreviewUrl) && (
//             <button
//               type="button"
//               onClick={() => setShowLargeImage(true)}
//               className="rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//             >
//               <img
//                 src={optimizedUrl || originalPreviewUrl || ""}
//                 alt="Photo preview"
//                 className="block max-h-[200px] max-w-full rounded-lg object-contain"
//               />
//             </button>
//           )}

//           <div className="w-full space-y-2">
//             <p className="break-words text-sm font-medium text-gray-700 dark:text-gray-200">
//               {file.name}
//             </p>

//             <p className="text-xs text-gray-500 dark:text-gray-400">
//               Original size: {(file.size / 1024).toFixed(2)} KB
//             </p>

//             {originalWidth !== null && (
//               <p className="text-xs text-gray-500 dark:text-gray-400">
//                 Original dimensions: {originalWidth} × {originalHeight} px
//               </p>
//             )}

//             {optimizedSize !== null && (
//               <>
//                 <p className="text-xs font-medium text-green-700 dark:text-green-400">
//                   Optimized image
//                 </p>

//                 <p className="text-xs text-gray-500 dark:text-gray-400">
//                   Dimensions: {optimizedWidth} × {optimizedHeight} px
//                 </p>

//                 <p className="text-xs text-gray-500 dark:text-gray-400">
//                   Size: {(optimizedSize / 1024).toFixed(2)} KB
//                 </p>
//               </>
//             )}

//             {thumbnailSize !== null && (
//               <p className="text-xs text-gray-500 dark:text-gray-400">
//                 Thumbnail: {(thumbnailSize / 1024).toFixed(2)} KB
//               </p>
//             )}

//             {saving && (
//               <p className="text-xs text-blue-600 dark:text-blue-400">
//                 Protecting original photo...
//               </p>
//             )}

//             {loading && (
//               <p className="text-sm text-blue-600 dark:text-blue-400">Processing photo...</p>
//             )}

//             {success && <p className="text-sm text-green-600 dark:text-green-400">{success}</p>}

//             {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
//           </div>
//         </div>
//       ) : (
//         <p className="py-12 text-gray-500 dark:text-gray-400">No image selected</p>
//       )}

//       {showLargeImage && (
//         <div
//           className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
//           onClick={() => setShowLargeImage(false)}
//           role="dialog"
//           aria-modal="true"
//         >
//           <img
//             src={optimizedUrl || originalPreviewUrl || ""}
//             alt="Larger photo"
//             className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
//           />
//         </div>
//       )}
//     </div>
//   );
// }

import { useEffect, useRef, useState } from "react";

import { resizeImage } from "@/services/imageProcessor";
import { createThumbnail } from "@/services/createThumbnail";
import { imageStorage } from "@/services/imageStorage";

interface Props {
  file: File | null;
  onSaved: () => Promise<void>;
}

export default function ImagePreview({ file, onSaved }: Props) {
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);
  const [optimizedFile, setOptimizedFile] = useState<File | null>(null);
  const [optimizedUrl, setOptimizedUrl] = useState<string | null>(null);

  const [originalWidth, setOriginalWidth] = useState<number | null>(null);
  const [originalHeight, setOriginalHeight] = useState<number | null>(null);
  const [optimizedWidth, setOptimizedWidth] = useState<number | null>(null);
  const [optimizedHeight, setOptimizedHeight] = useState<number | null>(null);

  const [optimizedSize, setOptimizedSize] = useState<number | null>(null);
  const [thumbnailSize, setThumbnailSize] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showLargeImage, setShowLargeImage] = useState(false);

  const onSavedRef = useRef(onSaved);

  // The file the UI currently shows. Used ONLY to decide whether to update the screen.
  const activeFileRef = useRef<File | null>(null);

  // Prevents processing the same File object twice (React StrictMode runs effects twice in dev).
  const processedFileRef = useRef<File | null>(null);

  useEffect(() => {
    onSavedRef.current = onSaved;
  }, [onSaved]);

  // Object URLs are created and revoked in their own effects so they never leak or get revoked early.
  useEffect(() => {
    if (!file) {
      setOriginalPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setOriginalPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!optimizedFile) {
      setOptimizedUrl(null);
      return;
    }

    const url = URL.createObjectURL(optimizedFile);
    setOptimizedUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [optimizedFile]);

  useEffect(() => {
    activeFileRef.current = file;

    if (!file) return;
    if (processedFileRef.current === file) return;

    processedFileRef.current = file;

    const isCurrent = () => activeFileRef.current === file;

    setLoading(true);
    setError(null);
    setSuccess(null);
    setShowLargeImage(false);

    setOptimizedFile(null);
    setOriginalWidth(null);
    setOriginalHeight(null);
    setOptimizedWidth(null);
    setOptimizedHeight(null);
    setOptimizedSize(null);
    setThumbnailSize(null);

    // IMPORTANT: this pipeline is never cancelled. Cancelling would leave the record in
    // "processing" state. Only screen updates are skipped when the user picked another photo.
    const processImage = async () => {
      let recordId: number | undefined;

      try {
        // Save original before any image processing, so the photo can never be lost.
        const saved = await imageStorage.saveOriginal(file);

        if (saved.duplicate) {
          if (isCurrent()) setSuccess("This photo is already saved.");
          return;
        }

        if (saved.id === undefined) {
          throw new Error("Unable to save original photo.");
        }

        recordId = saved.id;

        // Resize (max 1600 px, WebP/JPEG, ~75 quality, < 500 KB, EXIF-correct).
        // Dimensions come from the same decode, so they always match the oriented image.
        const resized = await resizeImage(file, {
          maxSize: 1600,
          quality: 0.75,
          format: "image/webp",
          maxFileSizeKB: 500,
        });

        if (isCurrent()) {
          setOriginalWidth(resized.originalWidth);
          setOriginalHeight(resized.originalHeight);
        }

        // Thumbnail (~400 px, < 50 KB).
        const thumbnail = await createThumbnail(resized.file, 400, 0.65, 50 * 1024);

        await imageStorage.updateProcessedImage(recordId, {
          optimized: resized.file,
          thumbnail,
          originalWidth: resized.originalWidth,
          originalHeight: resized.originalHeight,
          optimizedWidth: resized.width,
          optimizedHeight: resized.height,
        });

        if (isCurrent()) {
          setOptimizedFile(resized.file);
          setOptimizedWidth(resized.width);
          setOptimizedHeight(resized.height);
          setOptimizedSize(resized.file.size);
          setThumbnailSize(thumbnail.size);
          setSuccess("Photo saved and processed successfully.");
        }
      } catch (err) {
        console.error("Image processing error:", err);

        // Keep the original if compression or thumbnail creation fails; it is uploaded instead.
        if (recordId !== undefined) {
          try {
            await imageStorage.markCompressionFailed(recordId);

            if (isCurrent()) {
              setSuccess("Original photo saved. Processing failed; original will be uploaded.");
            }
          } catch (storageError) {
            console.error("Storage fallback failed:", storageError);

            if (isCurrent()) setError("Could not update image storage.");
          }
        } else if (isCurrent()) {
          setError(err instanceof Error ? err.message : "Unable to save original photo.");
        }
      } finally {
        if (isCurrent()) setLoading(false);

        // Always refresh the gallery and start uploads, even if the user already picked another photo.
        await onSavedRef.current();
      }
    };

    void processImage();
  }, [file]);

  return (
    <div className="flex w-full min-w-0 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
      {file ? (
        <div className="flex w-full max-w-md flex-col items-center gap-3">
          {(optimizedUrl || originalPreviewUrl) && (
            <button
              type="button"
              onClick={() => setShowLargeImage(true)}
              className="rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <img
                src={optimizedUrl || originalPreviewUrl || ""}
                alt="Photo preview"
                className="block max-h-[200px] max-w-full rounded-lg object-contain"
              />
            </button>
          )}

          <div className="w-full space-y-2">
            <p className="break-words text-sm font-medium text-gray-700 dark:text-gray-200">
              {file.name}
            </p>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Before: {(file.size / 1024).toFixed(2)} KB
              {originalWidth !== null && ` · ${originalWidth} × ${originalHeight} px`}
            </p>

            {optimizedSize !== null && (
              <p className="text-xs font-medium text-green-700 dark:text-green-400">
                After: {(optimizedSize / 1024).toFixed(2)} KB · {optimizedWidth} × {optimizedHeight}{" "}
                px
              </p>
            )}

            {thumbnailSize !== null && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Thumbnail: {(thumbnailSize / 1024).toFixed(2)} KB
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
        <p className="py-12 text-gray-500 dark:text-gray-400">No image selected</p>
      )}

      {showLargeImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowLargeImage(false)}
          role="dialog"
          aria-modal="true"
        >
          <img
            src={optimizedUrl || originalPreviewUrl || ""}
            alt="Larger photo"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  );
}
