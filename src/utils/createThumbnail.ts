export const createThumbnail = async (
  file: File,
  maxSize = 400,
  quality = 0.65,
  maxBytes = 50 * 1024,
): Promise<Blob> => {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });

  try {
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));

    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas context unavailable");
    }

    context.drawImage(bitmap, 0, 0, width, height);

    // Reduce quality until the thumbnail is below 50 KB
    let currentQuality = quality;

    while (currentQuality >= 0.35) {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Thumbnail creation failed"));
          },
          "image/webp",
          currentQuality,
        );
      });

      if (blob.size <= maxBytes) {
        return blob;
      }

      currentQuality -= 0.05;
    }

    // Return the smallest attempted result if 50 KB is not achievable
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error("Thumbnail creation failed"))),
        "image/webp",
        0.35,
      );
    });
  } finally {
    bitmap.close();
  }
};
