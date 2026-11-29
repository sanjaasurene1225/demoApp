// const loadImage = (file: Blob): Promise<HTMLImageElement> => {
//   return new Promise((resolve, reject) => {
//     const url = URL.createObjectURL(file);
//     const image = new Image();

//     image.onload = () => {
//       URL.revokeObjectURL(url);
//       resolve(image);
//     };

//     image.onerror = () => {
//       URL.revokeObjectURL(url);
//       reject(new Error("Unable to load thumbnail source."));
//     };

//     image.src = url;
//   });
// };
import { loadImage } from "./imageLoader";
export const createThumbnail = async (
  file: File,
  maxSize = 400,
  quality = 0.65,
  maxBytes = 50 * 1024,
): Promise<Blob> => {
  const image = await loadImage(file);
  const canvas = document.createElement("canvas");

  try {
    const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));

    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas context unavailable.");
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const formats = ["image/webp", "image/jpeg"] as const;

    for (const format of formats) {
      let currentQuality = quality;

      while (currentQuality >= 0.1) {
        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, format, currentQuality);
        });

        // Check actual output format.
        if (!blob || blob.type !== format) {
          break;
        }

        if (blob.size <= maxBytes) {
          return blob;
        }

        currentQuality = Math.max(0.05, currentQuality - 0.05);
      }
    }

    throw new Error(`Unable to create thumbnail below ${Math.round(maxBytes / 1024)} KB.`);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
};
