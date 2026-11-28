import Dexie, { type Table } from "dexie";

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

class ImageDatabase extends Dexie {
  images!: Table<StoredImage, number>;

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
