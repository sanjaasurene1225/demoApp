export type ImageFormat = "image/jpeg" | "image/webp";
import { loadImage } from "./imageLoader";
interface ResizeImageOptions {
  maxSize?: number;
  quality?: number;
  format?: ImageFormat;
  maxFileSizeKB?: number;
}

export interface ResizeResult {
  file: File;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
}

const MIN_QUALITY = 0.4;
const MAX_SCALE_STEPS = 5;
const SCALE_STEP = 0.85;

// Modern browsers (Chrome 81+, Safari 13.4+) apply EXIF orientation when an <img> is decoded,
// so naturalWidth/naturalHeight and drawImage() are already "upright". The canvas output
// has the rotation baked into the pixels (EXIF is dropped), so the result displays correctly everywhere.
// const loadImage = (source: Blob): Promise<HTMLImageElement> => {
//   return new Promise((resolve, reject) => {
//     const url = URL.createObjectURL(source);
//     const image = new Image();

//     image.onload = async () => {
//       try {
//         await image.decode();
//       } catch {
//         // decode() is only an optimisation; onload already fired.
//       }
//       URL.revokeObjectURL(url);
//       resolve(image);
//     };

//     image.onerror = () => {
//       URL.revokeObjectURL(url);
//       reject(new Error("Unable to load image."));
//     };

//     image.src = url;
//   });
// };

// Convert canvas to Blob and verify the browser really produced the requested format
// (iOS Safari silently returns PNG when it cannot encode WebP).
const canvasToBlob = (
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number,
): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Failed to encode ${format}.`));
          return;
        }

        if (blob.type !== format) {
          reject(new Error(`Unsupported output format: ${format}.`));
          return;
        }

        resolve(blob);
      },
      format,
      quality,
    );
  });
};

export const resizeImage = async (
  file: Blob & { name?: string },
  options: ResizeImageOptions = {},
): Promise<ResizeResult> => {
  const { maxSize = 1600, quality = 0.75, format = "image/webp", maxFileSizeKB = 500 } = options;

  const image = await loadImage(file);

  const originalWidth = image.naturalWidth;
  const originalHeight = image.naturalHeight;

  if (!originalWidth || !originalHeight) {
    throw new Error("Invalid image dimensions.");
  }

  const maxBytes = maxFileSizeKB * 1024;
  const baseName = (file.name ?? "image").replace(/\.[^.]+$/, "");

  // Try the preferred format first, then JPEG.
  const formats: ImageFormat[] =
    format === "image/webp" ? ["image/webp", "image/jpeg"] : ["image/jpeg"];
  const unsupported = new Set<ImageFormat>();

  let canvas: HTMLCanvasElement | null = document.createElement("canvas");

  try {
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas context unavailable.");
    }

    // Long side never exceeds maxSize.
    let scale = Math.min(1, maxSize / Math.max(originalWidth, originalHeight));

    // If even the lowest quality is too big, shrink a little and try again.
    for (let step = 0; step < MAX_SCALE_STEPS; step++) {
      const width = Math.max(1, Math.round(originalWidth * scale));
      const height = Math.max(1, Math.round(originalHeight * scale));

      canvas.width = width;
      canvas.height = height;

      // White background so transparent images do not become black in JPEG.
      context.fillStyle = "#fff";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      for (const currentFormat of formats) {
        if (unsupported.has(currentFormat)) continue;

        for (let q = quality; q >= MIN_QUALITY - 1e-9; q = Math.round((q - 0.05) * 100) / 100) {
          let blob: Blob;

          try {
            blob = await canvasToBlob(canvas, currentFormat, q);
          } catch (error) {
            console.warn(`${currentFormat} is unavailable. Trying fallback.`, error);
            unsupported.add(currentFormat);
            break;
          }

          if (blob.size <= maxBytes) {
            const extension = currentFormat === "image/webp" ? "webp" : "jpg";

            return {
              file: new File([blob], `${baseName}.${extension}`, {
                type: currentFormat,
                lastModified: Date.now(),
              }),
              width,
              height,
              originalWidth,
              originalHeight,
            };
          }
        }
      }

      scale *= SCALE_STEP;
    }

    throw new Error(`Unable to compress image below ${maxFileSizeKB} KB.`);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    canvas = null;
  }
};
