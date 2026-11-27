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
}

class ImageDatabase extends Dexie {
  images!: Table<StoredImage, number>;

  constructor() {
    super("ImageApplication");

    this.version(1).stores({
      images: "++id, name, createdAt",
    });
  }
}

export const imageDB = new ImageDatabase();
