import { imageDB, type StoredImage } from "@/db/imageDatabase";

export const imageStorage = {
  async save(data: StoredImage) {
    return await imageDB.images.add(data);
  },

  async getAll() {
    return await imageDB.images.orderBy("createdAt").reverse().toArray();
  },

  async getById(id: number) {
    return await imageDB.images.get(id);
  },

  async delete(id: number) {
    return await imageDB.images.delete(id);
  },

  async clear() {
    return await imageDB.images.clear();
  },
};
