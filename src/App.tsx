import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import ImagePreview from "./components/ImagePreview";
import PhotoUpload from "./components/UploadPhoto";
import TakePhoto from "./components/TakePhoto";
import Header from "./components/Header";

import { imageStorage } from "@/services/imageStorage";
import type { StoredImage } from "@/db/imageDatabase";

function App() {
  const { t } = useTranslation();

  const [image, setImage] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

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

    if (navigator.storage?.persist) {
      void navigator.storage.persist().then((granted) => {
        console.log("Persistent storage granted:", granted);
      });
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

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
      const result = await imageStorage.save(data);

      if (result.duplicate) {
        setMessage("duplicate");
        return;
      }

      if (!navigator.onLine) {
        setMessage("offlineSaved");
        return;
      }

      setMessage("uploading");

      await syncImages();

      setMessage("uploadAttempted");
    } catch (error) {
      console.error("Image save error:", error);
      setMessage("uploadFailed");
    }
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
      {/* Global Header - Outside Main Card */}
      <Header isOnline={isOnline} />

      {/* Main Application Content */}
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
          {/* Image Preview */}
          <div className="w-full min-w-0">
            <ImagePreview file={image} onSave={handleSave} />
          </div>

          {/* Status Message */}
          {message && (
            <p
              className="
              text-center text-sm
              text-gray-700
              dark:text-gray-300
            "
            >
              {t(`messages.${message}`)}
            </p>
          )}

          {/* Synchronization Status */}
          {isSyncing && (
            <p
              className="
              text-center text-sm
              text-blue-600
              dark:text-blue-400
            "
            >
              {t("messages.syncing")}
            </p>
          )}

          {/* Upload and Camera */}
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
