import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import ImagePreview from "./components/ImagePreview";
import Gallery from "./components/Gallery";
import PhotoUpload from "./components/UploadPhoto";
import TakePhoto from "./components/TakePhoto";
import Header from "./components/Header";

import { imageStorage } from "@/services/imageStorage";
import type { StoredImage } from "@/db/imageDatabase";

function App() {
  const { t } = useTranslation();

  const [savedImages, setSavedImages] = useState<StoredImage[]>([]);
  const [image, setImage] = useState<File | null>(null);
  const [message, setMessage] = useState("");

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

  const isSyncingRef = useRef(false);

  // Refresh gallery from IndexedDB
  const refreshGallery = useCallback(async () => {
    try {
      const images = await imageStorage.getAll();
      setSavedImages(images);
    } catch (error) {
      console.error("Gallery loading error:", error);
    }
  }, []);

  // Upload pending images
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

      await refreshGallery();
    }
  }, [refreshGallery]);

  // Initial loading and connection listeners
  useEffect(() => {
    void refreshGallery();

    const handleOnline = () => {
      setIsOnline(true);
      void syncImages();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    // Request persistent browser storage
    if (navigator.storage?.persist) {
      void navigator.storage.persist().then((granted) => {
        console.log("Persistent storage granted:", granted);
      });
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Check pending uploads on application start
    void syncImages();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshGallery, syncImages]);

  // Handle selected or captured photo
  const handleImage = (file: File) => {
    setImage(file);
    setMessage("");
  };

  // Called after original is saved and processing finishes
  const handleImageSaved = async () => {
    // Refresh gallery to show the saved image
    await refreshGallery();

    // Do not upload while offline
    if (!navigator.onLine) {
      setMessage("offlineSaved");
      return;
    }

    // Start uploading pending images
    setMessage("uploading");

    await syncImages();

    // Refresh gallery after upload attempt
    await refreshGallery();

    setMessage("uploadAttempted");
  };

  // Clear preview after processing is finished
  const handleProcessingComplete = () => {
    setImage(null);
  };

  return (
    <div
      className="
        min-h-screen
        bg-gray-100
        dark:bg-gray-950
        transition-colors duration-200
      "
    >
      {/* Global Header */}
      <Header isOnline={isOnline} />

      <main
        className="
          flex min-h-[calc(100vh-64px)]
          items-center justify-center
          px-4 py-10
        "
      >
        <div
          className="
            mx-auto flex w-full max-w-5xl
            flex-col gap-6
            rounded-xl
            border-2 border-dashed
            border-gray-300
            bg-white p-5 sm:p-6
            dark:border-gray-700
            dark:bg-gray-900
            transition-colors duration-200
          "
        >
          {/* New photo processing */}
          {image && (
            <div className="w-full min-w-0">
              <ImagePreview file={image} onSaved={handleImageSaved} />
            </div>
          )}

          {/* Status message */}
          {message && (
            <p className="text-center text-sm text-gray-700 dark:text-gray-300">
              {t(`messages.${message}`)}
            </p>
          )}

          {/* Upload synchronization status */}
          {isSyncing && (
            <p className="text-center text-sm text-blue-600 dark:text-blue-400">
              {t("messages.syncing")}
            </p>
          )}

          {/* Saved photo gallery */}
          <Gallery images={savedImages} />

          {/* Photo selection */}
          <div
            className="
              grid w-full
              grid-cols-1 gap-4
              sm:grid-cols-2
            "
          >
            <PhotoUpload onImageSelect={handleImage} />

            <TakePhoto onImageSelect={handleImage} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
