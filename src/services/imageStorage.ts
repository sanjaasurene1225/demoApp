import Dexie from "dexie";
import { imageDB, type StoredImage } from "@/db/imageDatabase";

const UPLOAD_ENDPOINT = "https://httpbin.org/post";

async function generateImageHash(image: Blob): Promise<string> {
  const buffer = await image.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export const imageStorage = {
  async save(data: StoredImage) {
    const contentHash = await generateImageHash(data.original);

    const existing = await imageDB.images.where("contentHash").equals(contentHash).first();

    if (existing) {
      return {
        duplicate: true,
        id: existing.id,
      };
    }

    try {
      const id = await imageDB.images.add({
        ...data,
        contentHash,
        uploadStatus: "pending",
        uploadAttempts: 0,
        lastUploadError: undefined,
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

  async getAll() {
    return await imageDB.images.orderBy("createdAt").reverse().toArray();
  },

  async getById(id: number) {
    return await imageDB.images.get(id);
  },

  async getPending() {
    // Older records without uploadStatus are also treated as pending.
    return await imageDB.images.filter((image) => image.uploadStatus !== "uploaded").toArray();
  },

  async upload(id: number) {
    const image = await imageDB.images.get(id);

    if (!image) {
      throw new Error("Image not found.");
    }

    if (image.uploadStatus === "uploaded") {
      return;
    }

    try {
      const formData = new FormData();

      // Use the compressed image, or the original if compression failed.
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

      const response = await fetch(UPLOAD_ENDPOINT, {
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

  async uploadPending() {
    if (!navigator.onLine) {
      return;
    }

    const pendingImages = await this.getPending();

    // Upload sequentially to avoid overwhelming the connection.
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
