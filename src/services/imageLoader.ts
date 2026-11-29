// export const loadImage = async (file: Blob): Promise<HTMLImageElement> => {
//   const url = URL.createObjectURL(file);

//   try {
//     const image = new Image();

//     await new Promise<void>((resolve, reject) => {
//       image.onload = () => resolve();
//       image.onerror = () => reject(new Error("Unable to load image. Unsupported image format."));

//       image.src = url;
//     });

//     return image;
//   } catch (error) {
//     throw error;
//   } finally {
//     URL.revokeObjectURL(url);
//   }
// };

export const loadImage = async (source: Blob): Promise<HTMLImageElement> => {
  const url = URL.createObjectURL(source);

  try {
    const image = new Image();

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();

      image.onerror = () => {
        reject(new Error("Unable to load image. Unsupported image format."));
      };

      image.src = url;
    });

    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
};
