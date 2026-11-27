import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import ImagePreview from "./components/ImagePreview";
import PhotoUpload from "./components/PhotoUpload";
import TakePhoto from "./components/TakePhoto";
import { imageStorage } from "@/services/imageStorage";
import type { StoredImage } from "@/db/imageDatabase";

function App() {
  const [image, setImage] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

  // Prevent multiple synchronization processes.
  const isSyncingRef = useRef(false);

  const syncImages = useCallback(async () => {
    if (!navigator.onLine || isSyncingRef.current) return;

    isSyncingRef.current = true;
    setIsSyncing(true);

    try {
      await imageStorage.uploadPending();
    } catch (error) {
      console.error("Image synchronization error:", error);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void syncImages();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    // Request persistent browser storage.
    if (navigator.storage?.persist) {
      void navigator.storage.persist().then((granted) => {
        console.log("Persistent storage granted:", granted);
      });
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Synchronize pending images when the app opens.
    void syncImages();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [syncImages]);

  const handleImage = (file: File) => {
    setImage(file);
    setMessage("");
  };

  const handleSave = async (data: StoredImage) => {
    try {
      // Save locally first.
      const result = await imageStorage.save(data);

      if (result.duplicate) {
        setMessage("This image has already been saved!");
        return;
      }

      if (!navigator.onLine) {
        setMessage("Image saved locally. Waiting for internet connection.");
        return;
      }

      setMessage("Image saved locally. Uploading...");

      await syncImages();

      setMessage("Image saved locally. Upload synchronization attempted.");
    } catch (error) {
      console.error("Image save error:", error);
      setMessage("Image saved locally, but upload failed. It will be retried.");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 rounded-xl border-2 border-dashed border-gray-300 bg-white p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Image Application</h1>

          <span
            className={`rounded-full px-3 py-1 text-sm ${
              isOnline ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
            }`}
          >
            {isOnline ? "Online" : "Offline"}
          </span>
        </div>

        <div className="w-full min-w-0">
          <ImagePreview file={image} onSave={handleSave} />
        </div>

        {message && <p className="text-center text-sm text-gray-700">{message}</p>}

        {isSyncing && (
          <p className="text-center text-sm text-blue-600">Synchronizing pending images...</p>
        )}

        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <PhotoUpload onImageSelect={handleImage} />
          <TakePhoto onImageSelect={handleImage} />
        </div>
      </div>
    </main>
  );
}

export default App;
