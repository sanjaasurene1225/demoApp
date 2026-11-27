export type ImageFormat = "image/jpeg" | "image/webp";

interface ResizeImageOptions {
  maxSize?: number;
  quality?: number;
  format?: ImageFormat;
  maxFileSizeKB?: number;
}

export const resizeImage = async (file: File, options: ResizeImageOptions = {}): Promise<File> => {
  const { maxSize = 1600, quality = 0.75, format = "image/webp", maxFileSizeKB = 500 } = options;

  let bitmap: ImageBitmap | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });

    let { width, height } = bitmap;

    const longestSide = Math.max(width, height);

    if (longestSide > maxSize) {
      const scale = maxSize / longestSide;
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas context unavailable");
    }

    context.drawImage(bitmap, 0, 0, width, height);

    const maxBytes = maxFileSizeKB * 1024;
    let currentQuality = quality;
    let blob: Blob | null = null;

    for (let attempt = 0; attempt < 8; attempt++) {
      blob = await new Promise<Blob>((resolve, reject) => {
        canvas!.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Image compression failed"));
          },
          format,
          currentQuality,
        );
      });

      if (blob.type !== format) {
        throw new Error(`Unsupported output format: ${format}`);
      }

      if (blob.size <= maxBytes) {
        break;
      }

      currentQuality = Math.max(0.1, currentQuality - 0.1);
    }

    if (!blob || blob.size > maxBytes) {
      throw new Error(`Unable to compress image below ${maxFileSizeKB} KB`);
    }

    const extension = format === "image/webp" ? "webp" : "jpg";

    const filename = file.name.replace(/\.[^.]+$/, "");

    return new File([blob], `${filename}.${extension}`, {
      type: format,
      lastModified: Date.now(),
    });
  } finally {
    bitmap?.close();

    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
};
