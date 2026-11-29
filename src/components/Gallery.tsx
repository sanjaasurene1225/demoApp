// import { useEffect, useState } from "react";
// import type { StoredImage } from "@/db/imageDatabase";

// interface Props {
//   images: StoredImage[];
// }

// function formatSize(size: number) {
//   return `${(size / 1024).toFixed(2)} KB`;
// }

// function getStatus(image: StoredImage) {
//   if (image.uploadStatus === "uploaded") return "uploaded";
//   if (image.processingStatus === "processing") return "processing";
//   if (image.lastUploadError) return "failed";
//   return "pending";
// }

// function GalleryImage({ image, onClick }: { image: StoredImage; onClick: () => void }) {
//   const [thumbnailUrl, setThumbnailUrl] = useState("");

//   useEffect(() => {
//     const url = URL.createObjectURL(image.thumbnail);
//     setThumbnailUrl(url);

//     return () => URL.revokeObjectURL(url);
//   }, [image.thumbnail]);

//   const status = getStatus(image);

//   const statusStyles: Record<ReturnType<typeof getStatus>, string> = {
//     uploaded: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
//     pending: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
//     processing: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
//     failed: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
//   };

//   return (
//     <div className="min-w-0">
//       <button
//         type="button"
//         onClick={onClick}
//         className="block w-full overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//         title="View larger image"
//       >
//         {thumbnailUrl && (
//           <img
//             src={thumbnailUrl}
//             alt={image.name}
//             className="aspect-square w-full object-cover transition-transform hover:scale-105"
//           />
//         )}
//       </button>

//       <p className="mt-2 break-words text-sm font-medium text-gray-800 dark:text-gray-200">
//         {image.name}
//       </p>

//       <span
//         className={`mt-1 inline-block rounded-full px-2 py-1 text-xs font-medium capitalize ${statusStyles[status]}`}
//       >
//         {status}
//       </span>
//     </div>
//   );
// }

// export default function Gallery({ images }: Props) {
//   const [selectedImage, setSelectedImage] = useState<StoredImage | null>(null);

//   const [originalUrl, setOriginalUrl] = useState("");

//   useEffect(() => {
//     if (!selectedImage) {
//       setOriginalUrl("");
//       return;
//     }

//     const url = URL.createObjectURL(selectedImage.original);
//     setOriginalUrl(url);

//     return () => URL.revokeObjectURL(url);
//   }, [selectedImage]);

//   useEffect(() => {
//     if (!selectedImage) return;

//     const handleKeyDown = (event: KeyboardEvent) => {
//       if (event.key === "Escape") setSelectedImage(null);
//     };

//     window.addEventListener("keydown", handleKeyDown);

//     return () => window.removeEventListener("keydown", handleKeyDown);
//   }, [selectedImage]);

//   const uploaded = images.filter((image) => getStatus(image) === "uploaded").length;

//   const pending = images.filter((image) => getStatus(image) === "pending").length;

//   const failed = images.filter((image) => getStatus(image) === "failed").length;

//   return (
//     <section className="w-full rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
//       <h2 className="text-lg font-semibold text-gray-900 dark:text-white">List</h2>

//       <div className="mb-4 mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
//         <span className="text-gray-500 dark:text-gray-400">
//           {images.length} {images.length === 1 ? "photo" : "photos"}
//         </span>

//         <div className="flex flex-wrap gap-3">
//           <span className="text-green-700 dark:text-green-400">{uploaded} uploaded</span>

//           <span className="text-yellow-700 dark:text-yellow-400">{pending} pending</span>

//           {failed > 0 && <span className="text-red-600 dark:text-red-400">{failed} failed</span>}
//         </div>
//       </div>

//       {images.length === 0 ? (
//         <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center dark:border-gray-700">
//           <p className="text-sm text-gray-500 dark:text-gray-400">No saved photos yet.</p>
//           <p className="mt-1 text-xs text-gray-400">Saved photos will appear here.</p>
//         </div>
//       ) : (
//         <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
//           {images.map((image) => (
//             <GalleryImage key={image.id} image={image} onClick={() => setSelectedImage(image)} />
//           ))}
//         </div>
//       )}

//       {/* Larger Image Preview */}
//       {selectedImage && (
//         <div
//           className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
//           onClick={() => setSelectedImage(null)}
//           role="dialog"
//           aria-modal="true"
//           aria-label="Saved image preview"
//         >
//           <div
//             className="relative max-h-[95vh] max-w-4xl overflow-auto rounded-lg bg-white p-4 dark:bg-gray-900"
//             onClick={(event) => event.stopPropagation()}
//           >
//             <button
//               type="button"
//               onClick={() => setSelectedImage(null)}
//               className="absolute right-3 top-2 z-10 rounded-full bg-gray-800 px-3 py-1 text-xl text-white"
//               aria-label="Close preview"
//             >
//               &times;
//             </button>

//             {originalUrl && (
//               <img
//                 src={originalUrl}
//                 alt={selectedImage.name}
//                 className="max-h-[70vh] max-w-full rounded-lg object-contain"
//               />
//             )}

//             <div className="mt-4 space-y-1 text-sm text-gray-700 dark:text-gray-300">
//               <p className="break-all font-medium">{selectedImage.name}</p>

//               <p>
//                 Original dimensions: {selectedImage.originalWidth} × {selectedImage.originalHeight}{" "}
//                 px
//               </p>

//               <p>Original size: {formatSize(selectedImage.originalSize)}</p>

//               <p>
//                 Upload status:{" "}
//                 <span className="font-medium capitalize">{getStatus(selectedImage)}</span>
//               </p>

//               {selectedImage.lastUploadError && (
//                 <p className="text-red-500">Error: {selectedImage.lastUploadError}</p>
//               )}
//             </div>
//           </div>
//         </div>
//       )}
//     </section>
//   );
// }

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { StoredImage } from "@/db/imageDatabase";

interface Props {
  images: StoredImage[];
}

const kb = (bytes: number) => `${(bytes / 1024).toFixed(0)} KB`;

function useBlobUrl(blob: Blob | null, deps: unknown[]) {
  const [url, setUrl] = useState<string | null>(null);
  const blobRef = useRef(blob);
  blobRef.current = blob;

  useEffect(() => {
    if (!blobRef.current) {
      setUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(blobRef.current);
    setUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return url;
}

function Thumb({ image, onOpen }: { image: StoredImage; onOpen: () => void }) {
  const { t } = useTranslation();

  // Blob objects change identity on every DB read, so key on stable fields instead.
  const url = useBlobUrl(image.thumbnail, [image.id, image.thumbnailSize, image.processingStatus]);

  const status =
    image.uploadStatus === "uploaded"
      ? t("gallery.uploaded", "Uploaded")
      : image.processingStatus === "processing"
        ? t("gallery.processing", "Processing")
        : t("gallery.waiting", "Waiting to upload");

  return (
    <li className="flex flex-col gap-1">
      <button
        type="button"
        onClick={onOpen}
        className="aspect-square w-full overflow-hidden rounded-lg bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800"
      >
        {url && <img src={url} alt={image.name} className="h-full w-full object-cover" />}
      </button>

      <p
        className={`text-xs ${
          image.uploadStatus === "uploaded"
            ? "text-green-700 dark:text-green-400"
            : "text-amber-700 dark:text-amber-400"
        }`}
      >
        {status}
      </p>

      <p className="text-xs text-gray-500 dark:text-gray-400">
        {kb(image.originalSize)} → {kb(image.optimizedSize)}
      </p>
    </li>
  );
}

function Lightbox({ image, onClose }: { image: StoredImage; onClose: () => void }) {
  // Larger photo: optimized version, or the original if compression failed.
  const blob = image.compressionFailed ? image.original : image.optimized;
  const url = useBlobUrl(blob, [image.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {url && (
        <img
          src={url}
          alt={image.name}
          className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
        />
      )}
    </div>
  );
}

export default function Gallery({ images }: Props) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selected = images.find((image) => image.id === selectedId) ?? null;

  if (images.length === 0) {
    return (
      <p className="text-center text-sm text-gray-500 dark:text-gray-400">
        {t("gallery.empty", "No saved photos yet.")}
      </p>
    );
  }

  return (
    <section className="w-full">
      <h2 className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-200">
        {t("gallery.title", "Saved photos")} ({images.length})
      </h2>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {images.map((image) => (
          <Thumb key={image.id} image={image} onOpen={() => setSelectedId(image.id ?? null)} />
        ))}
      </ul>

      {selected && (
        <Lightbox key={selected.id} image={selected} onClose={() => setSelectedId(null)} />
      )}
    </section>
  );
}
