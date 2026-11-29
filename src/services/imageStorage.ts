import Dexie from "dexie";
import { imageDB } from "@/db/imageDatabase";

// Relative URL works on a phone and when deployed (Worker serves both app and API).
// "localhost" would point at the phone itself, and http:// from an https page is blocked.
// Override with VITE_UPLOAD_URL if the API lives elsewhere.
const UPLOAD_URL: string = import.meta.env.VITE_UPLOAD_URL ?? "/api/upload";
const UPLOAD_TIMEOUT_MS = 10_000;

// Test switch for the reviewers: success, simulated failure, simulated timeout.
export type UploadMode = "success" | "fail" | "timeout";
let uploadMode: UploadMode = "success";

export const setUploadMode = (mode: UploadMode) => {
  uploadMode = mode;
};

export const getUploadMode = () => uploadMode;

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

  // 3b. Crash recovery: if the tab was closed/killed mid-processing, the record would stay
  // "processing" forever and never upload. Call once at app start (nothing is processing yet).
  async recoverInterrupted() {
    const stuck = await imageDB.images.where("processingStatus").equals("processing").toArray();

    for (const image of stuck) {
      if (image.id !== undefined) {
        await this.markCompressionFailed(image.id);
      }
    }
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

  async countPending() {
    return await imageDB.images.filter((image) => image.uploadStatus !== "uploaded").count();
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

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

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
          contentHash: image.contentHash,
          originalSize: image.originalSize,
          compressionFailed: image.compressionFailed ?? false,
        }),
      );

      const url = uploadMode === "success" ? UPLOAD_URL : `${UPLOAD_URL}?mode=${uploadMode}`;

      let response: Response;

      try {
        response = await fetch(url, {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
      } catch (error) {
        if (controller.signal.aborted) {
          throw new Error(`Upload timed out after ${UPLOAD_TIMEOUT_MS / 1000}s`);
        }

        throw error;
      }

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(`Upload failed: HTTP ${response.status} - ${responseText}`);
      }

      const result = JSON.parse(responseText);

      if (result.success !== true) {
        throw new Error("Server did not confirm successful upload.");
      }

      // Only now is the photo marked uploaded. Any failure above leaves it in the queue.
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
    } finally {
      window.clearTimeout(timer);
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
