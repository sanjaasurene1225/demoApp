import Dexie, { type Table } from "dexie";

// What the app works with (Blobs), used by Gallery, ImagePreview, etc.
export interface StoredImage {
  id?: number;
  name: string;

  original: Blob;
  optimized: Blob;
  thumbnail: Blob;

  originalWidth: number;
  originalHeight: number;
  optimizedWidth: number;
  optimizedHeight: number;

  originalSize: number;
  optimizedSize: number;
  thumbnailSize: number;

  createdAt: Date;
  contentHash?: string;

  uploadStatus?: "pending" | "uploaded";
  uploadAttempts?: number;
  lastUploadError?: string;

  compressionFailed?: boolean;

  processingStatus?: "processing" | "completed" | "failed";
}

// iOS Safari often fails with "Error preparing Blob/File data to be stored in object store"
// when a File/Blob is written to IndexedDB. Raw bytes (ArrayBuffer) are stored instead.
export interface StoredBytes {
  data: ArrayBuffer;
  type: string;
}

// What is actually written to IndexedDB.
// A plain Blob is still accepted when reading, so older saved records keep working.
export type StoredImageRecord = Omit<StoredImage, "original" | "optimized" | "thumbnail"> & {
  original: StoredBytes | Blob;
  optimized?: StoredBytes | Blob;
  thumbnail?: StoredBytes | Blob;
};

export const toStoredBytes = async (blob: Blob): Promise<StoredBytes> => ({
  data: await blob.arrayBuffer(),
  type: blob.type,
});

export const fromStoredBytes = (value: StoredBytes | Blob): Blob =>
  value instanceof Blob ? value : new Blob([value.data], { type: value.type });

class ImageDatabase extends Dexie {
  images!: Table<StoredImageRecord, number>;

  constructor() {
    super("ImageApplication");

    this.version(1).stores({
      images: "++id, name, createdAt",
    });

    this.version(2).stores({
      images: "++id, name, createdAt, &contentHash",
    });

    this.version(3).stores({
      images: "++id, name, createdAt, &contentHash, uploadStatus",
    });

    // Version 4: Add processing status index
    this.version(4).stores({
      images: "++id, name, createdAt, &contentHash, uploadStatus, processingStatus",
    });
  }
}

export const imageDB = new ImageDatabase();
