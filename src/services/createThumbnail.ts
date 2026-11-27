const loadImage = (file: Blob): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to load thumbnail source."));
    };

    image.src = url;
  });
};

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

    let currentQuality = quality;

    while (currentQuality >= 0.1) {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Thumbnail creation failed."));
          },
          "image/webp",
          currentQuality,
        );
      });

      if (blob.type !== "image/webp") {
        throw new Error("WebP thumbnail encoding is unsupported.");
      }

      if (blob.size <= maxBytes) {
        return blob;
      }

      currentQuality -= 0.05;
    }

    throw new Error("Unable to create thumbnail below 50 KB.");
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
};
