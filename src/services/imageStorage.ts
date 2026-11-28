import Dexie from "dexie";
import { imageDB, type StoredImage } from "@/db/imageDatabase";

const MOCK_ENDPOINT = "/api/upload";

async function generateImageHash(image: Blob): Promise<string> {
  const buffer = await image.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export const imageStorage = {
  // 1. Save original image immediately
  async saveOriginal(file: File) {
    const contentHash = await generateImageHash(file);

    const existing = await imageDB.images.where("contentHash").equals(contentHash).first();

    if (existing) {
      return {
        duplicate: true,
        id: existing.id,
      };
    }

    try {
      const id = await imageDB.images.add({
        name: file.name,

        // Preserve original as the safety copy
        original: file,

        // Initially use original until processing completes
        optimized: file,
        thumbnail: file,

        originalWidth: 0,
        originalHeight: 0,
        optimizedWidth: 0,
        optimizedHeight: 0,

        originalSize: file.size,
        optimizedSize: file.size,
        thumbnailSize: file.size,

        createdAt: new Date(),
        contentHash,

        uploadStatus: "pending",
        uploadAttempts: 0,
        compressionFailed: false,
        processingStatus: "processing",
      });

      return {
        duplicate: false,
        id,
      };
    } catch (error) {
      if (error instanceof Dexie.ConstraintError) {
        const duplicate = await imageDB.images.where("contentHash").equals(contentHash).first();

        return {
          duplicate: true,
          id: duplicate?.id,
        };
      }

      throw error;
    }
  },

  // 2. Update existing record after successful processing
  async updateProcessedImage(
    id: number,
    data: {
      optimized: Blob;
      thumbnail: Blob;
      originalWidth: number;
      originalHeight: number;
      optimizedWidth: number;
      optimizedHeight: number;
    },
  ) {
    const image = await imageDB.images.get(id);

    if (!image) {
      throw new Error("Original image not found in IndexedDB.");
    }

    return await imageDB.images.update(id, {
      optimized: data.optimized,
      thumbnail: data.thumbnail,

      originalWidth: data.originalWidth,
      originalHeight: data.originalHeight,

      optimizedWidth: data.optimizedWidth,
      optimizedHeight: data.optimizedHeight,

      optimizedSize: data.optimized.size,
      thumbnailSize: data.thumbnail.size,

      compressionFailed: false,
      processingStatus: "completed",
    });
  },

  // 3. Preserve original if compression fails
  async markCompressionFailed(id: number) {
    const image = await imageDB.images.get(id);

    if (!image) {
      throw new Error("Original image not found in IndexedDB.");
    }

    return await imageDB.images.update(id, {
      optimized: image.original,
      thumbnail: image.original,

      optimizedSize: image.original.size,
      thumbnailSize: image.original.size,

      compressionFailed: true,
      processingStatus: "failed",
    });
  },

  async getAll() {
    return await imageDB.images.orderBy("createdAt").reverse().toArray();
  },

  async getById(id: number) {
    return await imageDB.images.get(id);
  },

  // 4. Get images ready for upload
  async getPending() {
    return await imageDB.images
      .filter(
        (image) => image.uploadStatus !== "uploaded" && image.processingStatus !== "processing",
      )
      .toArray();
  },

  // 5. Upload image
  async upload(id: number) {
    const image = await imageDB.images.get(id);

    if (!image) {
      throw new Error("Image not found.");
    }

    if (image.uploadStatus === "uploaded") {
      return;
    }

    // Never upload an image still being processed
    if (image.processingStatus === "processing") {
      return;
    }

    try {
      const formData = new FormData();

      // Preserve original as fallback
      const uploadFile = image.compressionFailed ? image.original : image.optimized;

      formData.append("image", uploadFile, image.name);

      formData.append(
        "metadata",
        JSON.stringify({
          id: image.id,
          name: image.name,
          originalSize: image.originalSize,
          compressionFailed: image.compressionFailed ?? false,
        }),
      );

      const response = await fetch(MOCK_ENDPOINT, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: HTTP ${response.status}`);
      }

      await imageDB.images.update(id, {
        uploadStatus: "uploaded",
        lastUploadError: undefined,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown upload error";

      await imageDB.images.update(id, {
        uploadStatus: "pending",
        uploadAttempts: (image.uploadAttempts ?? 0) + 1,
        lastUploadError: message,
      });

      throw error;
    }
  },

  // 6. Upload all pending images sequentially
  async uploadPending() {
    if (!navigator.onLine) return;

    const pendingImages = await this.getPending();

    for (const image of pendingImages) {
      if (!navigator.onLine) break;
      if (!image.id) continue;

      try {
        await this.upload(image.id);
      } catch (error) {
        console.error(`Could not upload image ${image.id}:`, error);
      }
    }
  },

  async delete(id: number) {
    return await imageDB.images.delete(id);
  },

  async clear() {
    return await imageDB.images.clear();
  },
};
