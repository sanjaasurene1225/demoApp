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
    let currentQuality = quality;

    for (let attempt = 0; attempt < 12; attempt++) {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas!.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Image compression failed."));
          },
          format,
          currentQuality,
        );
      });

      // Some browsers may not support WebP encoding.
      if (blob.type !== format) {
        throw new Error(`Unsupported output format: ${format}.`);
      }

      if (blob.size <= maxBytes) {
        const extension = format === "image/webp" ? "webp" : "jpg";
        const filename = file.name.replace(/\.[^.]+$/, "");

        return new File([blob], `${filename}.${extension}`, {
          type: format,
          lastModified: Date.now(),
        });
      }

      currentQuality = Math.max(0.1, currentQuality - 0.05);
    }

    throw new Error("Unable to compress image below 500 KB.");
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    canvas = null;
  }
};
