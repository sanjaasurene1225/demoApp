export type ImageFormat = "image/jpeg" | "image/webp";

interface ResizeImageOptions {
  maxSize?: number;
  quality?: number;
  format?: ImageFormat;
  maxFileSizeKB?: number;
}

const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to load image."));
    };

    image.src = url;
  });
};

// Convert canvas to Blob and verify the actual format.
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

export const resizeImage = async (file: File, options: ResizeImageOptions = {}): Promise<File> => {
  const { maxSize = 1600, quality = 0.75, format = "image/webp", maxFileSizeKB = 500 } = options;

  const image = await loadImage(file);

  let canvas: HTMLCanvasElement | null = document.createElement("canvas");

  try {
    let width = image.naturalWidth;
    let height = image.naturalHeight;

    if (!width || !height) {
      throw new Error("Invalid image dimensions.");
    }

    const scale = Math.min(1, maxSize / Math.max(width, height));

    width = Math.round(width * scale);
    height = Math.round(height * scale);

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas context unavailable.");
    }

    context.drawImage(image, 0, 0, width, height);

    const maxBytes = maxFileSizeKB * 1024;

    // Try preferred format first, then JPEG.
    const formats: ImageFormat[] =
      format === "image/webp" ? ["image/webp", "image/jpeg"] : ["image/jpeg"];

    for (const currentFormat of formats) {
      let currentQuality = quality;

      for (let attempt = 0; attempt < 12; attempt++) {
        let blob: Blob;

        try {
          blob = await canvasToBlob(canvas, currentFormat, currentQuality);
        } catch (error) {
          console.warn(`${currentFormat} is unavailable. Trying fallback.`, error);
          break;
        }

        if (blob.size <= maxBytes) {
          const extension = currentFormat === "image/webp" ? "webp" : "jpg";

          const filename = file.name.replace(/\.[^.]+$/, "");

          return new File([blob], `${filename}.${extension}`, {
            type: currentFormat,
            lastModified: Date.now(),
          });
        }

        currentQuality = Math.max(0.1, currentQuality - 0.05);
      }
    }

    throw new Error(`Unable to compress image below ${maxFileSizeKB} KB.`);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    canvas = null;
  }
};
