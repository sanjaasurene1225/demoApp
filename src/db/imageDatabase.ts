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

  // Upload queue
  uploadStatus?: "pending" | "uploaded";
  uploadAttempts?: number;
  lastUploadError?: string;
  compressionFailed?: boolean;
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
  }
}

export const imageDB = new ImageDatabase();
