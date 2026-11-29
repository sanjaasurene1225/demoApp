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
