// import { useCallback, useEffect, useRef, useState } from "react";
// import { useTranslation } from "react-i18next";

// import ImagePreview from "./components/ImagePreview";
// import Gallery from "./components/Gallery";
// import PhotoUpload from "./components/UploadPhoto";
// import TakePhoto from "./components/TakePhoto";
// import Header from "./components/Header";

// import { imageStorage } from "@/services/imageStorage";
// import type { StoredImage } from "@/db/imageDatabase";

// function App() {
//   const { t } = useTranslation();

//   const [savedImages, setSavedImages] = useState<StoredImage[]>([]);
//   const [image, setImage] = useState<File | null>(null);
//   const [message, setMessage] = useState("");

//   const [isOnline, setIsOnline] = useState(navigator.onLine);
//   const [isSyncing, setIsSyncing] = useState(false);

//   const isSyncingRef = useRef(false);

//   // Refresh gallery from IndexedDB
//   const refreshGallery = useCallback(async () => {
//     try {
//       const images = await imageStorage.getAll();
//       setSavedImages(images);
//     } catch (error) {
//       console.error("Gallery loading error:", error);
//     }
//   }, []);

//   // Upload pending images
//   const syncImages = useCallback(async () => {
//     if (!navigator.onLine || isSyncingRef.current) return;

//     isSyncingRef.current = true;
//     setIsSyncing(true);

//     try {
//       await imageStorage.uploadPending();
//     } catch (error) {
//       console.error("Image synchronization error:", error);
//     } finally {
//       isSyncingRef.current = false;
//       setIsSyncing(false);

//       await refreshGallery();
//     }
//   }, [refreshGallery]);

//   // Initial loading and connection listeners
//   useEffect(() => {
//     void refreshGallery();

//     const handleOnline = () => {
//       setIsOnline(true);
//       void syncImages();
//     };

//     const handleOffline = () => {
//       setIsOnline(false);
//     };

//     // Request persistent browser storage
//     if (navigator.storage?.persist) {
//       void navigator.storage.persist().then((granted) => {
//         console.log("Persistent storage granted:", granted);
//       });
//     }

//     window.addEventListener("online", handleOnline);
//     window.addEventListener("offline", handleOffline);

//     // Check pending uploads on application start
//     void syncImages();

//     return () => {
//       window.removeEventListener("online", handleOnline);
//       window.removeEventListener("offline", handleOffline);
//     };
//   }, [refreshGallery, syncImages]);

//   // Handle selected or captured photo
//   const handleImage = (file: File) => {
//     setImage(file);
//     setMessage("");
//   };

//   // const handleImageSaved = useCallback(async () => {
//   //   // Refresh gallery to show the saved image
//   //   await refreshGallery();

//   //   // Do not upload while offline
//   //   if (!navigator.onLine) {
//   //     setMessage("offlineSaved");
//   //     return;
//   //   }

//   //   // Start uploading pending images
//   //   setMessage("uploading");

//   //   await syncImages();

//   //   // Refresh gallery after upload attempt
//   //   await refreshGallery();

//   //   setMessage("uploadAttempted");
//   // }, [refreshGallery, syncImages]);

//   const handleImageSaved = useCallback(async () => {
//     await refreshGallery();

//     if (!navigator.onLine) {
//       setMessage("offlineSaved");
//       return;
//     }

//     setMessage("uploading");

//     await syncImages();

//     await refreshGallery();

//     setMessage("uploadAttempted");
//   }, [refreshGallery, syncImages]);
//   return (
//     <div
//       className="
//         min-h-screen
//         bg-gray-100
//         dark:bg-gray-950
//         transition-colors duration-200
//       "
//     >
//       {/* Global Header */}
//       <Header isOnline={isOnline} />

//       <main
//         className="
//           flex min-h-[calc(100vh-64px)]
//           items-center justify-center
//           px-4 py-10
//         "
//       >
//         <div
//           className="
//             mx-auto flex w-full max-w-5xl
//             flex-col gap-6
//             rounded-xl
//             border-2 border-dashed
//             border-gray-300
//             bg-white p-5 sm:p-6
//             dark:border-gray-700
//             dark:bg-gray-900
//             transition-colors duration-200
//           "
//         >
//           {/* New photo processing */}
//           {image && (
//             <div className="w-full min-w-0">
//               <ImagePreview file={image} onSaved={handleImageSaved} />
//             </div>
//           )}

//           {/* Status message */}
//           {message && (
//             <p className="text-center text-sm text-gray-700 dark:text-gray-300">
//               {t(`messages.${message}`)}
//             </p>
//           )}

//           {/* Upload synchronization status */}
//           {isSyncing && (
//             <p className="text-center text-sm text-blue-600 dark:text-blue-400">
//               {t("messages.syncing")}
//             </p>
//           )}

//           {/* Saved photo gallery */}
//           <Gallery images={savedImages} />

//           {/* Photo selection */}
//           <div
//             className="
//               grid w-full
//               grid-cols-1 gap-4
//               sm:grid-cols-2
//             "
//           >
//             <PhotoUpload onImageSelect={handleImage} />

//             <TakePhoto onImageSelect={handleImage} />
//           </div>
//         </div>
//       </main>
//     </div>
//   );
// }

// export default App;

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import ImagePreview from "./components/ImagePreview";
import Gallery from "./components/Gallery";
import PhotoUpload from "./components/UploadPhoto";
import TakePhoto from "./components/TakePhoto";
import Header from "./components/Header";

import { imageStorage, setUploadMode, type UploadMode } from "@/services/imageStorage";
import type { StoredImage } from "@/db/imageDatabase";

// How often queued photos are retried while the app is open (covers failures and timeouts).
const RETRY_INTERVAL_MS = 15_000;

function App() {
  const { t } = useTranslation();

  const [savedImages, setSavedImages] = useState<StoredImage[]>([]);
  const [image, setImage] = useState<File | null>(null);
  const [message, setMessage] = useState("");

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [mode, setMode] = useState<UploadMode>("success");

  const isSyncingRef = useRef(false);
  const syncAgainRef = useRef(false);

  const pendingCount = savedImages.filter((item) => item.uploadStatus !== "uploaded").length;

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
    if (!navigator.onLine) return;

    // A sync is already running: ask it to run once more so photos saved in the meantime are not skipped.
    if (isSyncingRef.current) {
      syncAgainRef.current = true;
      return;
    }

    isSyncingRef.current = true;
    setIsSyncing(true);

    try {
      do {
        syncAgainRef.current = false;

        try {
          await imageStorage.uploadPending();
        } catch (error) {
          console.error("Image synchronization error:", error);
        }

        await refreshGallery();
      } while (syncAgainRef.current);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [refreshGallery]);

  // Initial loading, connection listeners and automatic retry
  useEffect(() => {
    void (async () => {
      try {
        // A photo left in "processing" by a closed tab would never upload; fall back to its original.
        await imageStorage.recoverInterrupted();
      } catch (error) {
        console.error("Recovery error:", error);
      }

      await refreshGallery();
      await syncImages();
    })();

    const handleOnline = () => {
      setIsOnline(true);
      void syncImages();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    const handleVisible = () => {
      if (document.visibilityState === "visible") void syncImages();
    };

    // Request persistent browser storage
    if (navigator.storage?.persist) {
      void navigator.storage.persist().then((granted) => {
        console.log("Persistent storage granted:", granted);
      });
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisible);

    // Retry queued photos periodically (failed or timed-out uploads stay in the queue).
    const retryTimer = window.setInterval(() => {
      void syncImages();
    }, RETRY_INTERVAL_MS);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisible);
      window.clearInterval(retryTimer);
    };
  }, [refreshGallery, syncImages]);

  // Handle selected or captured photo
  const handleImage = (file: File) => {
    setImage(file);
    setMessage("");
  };

  const handleImageSaved = useCallback(async () => {
    await refreshGallery();

    if (!navigator.onLine) {
      setMessage("offlineSaved");
      return;
    }

    setMessage("uploading");

    await syncImages();

    const stillPending = await imageStorage.countPending();

    setMessage(stillPending === 0 ? "uploaded" : "queued");
  }, [refreshGallery, syncImages]);

  const handleModeChange = (next: UploadMode) => {
    setMode(next);
    setUploadMode(next);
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

          {/* Test panel: simulate server behaviour. Queued photos retry automatically. */}
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200">
            <label htmlFor="upload-mode" className="font-medium">
              {t("test.label", "Test upload mode")}
            </label>

            <select
              id="upload-mode"
              value={mode}
              onChange={(event) => handleModeChange(event.target.value as UploadMode)}
              className="rounded border border-gray-300 bg-white px-2 py-1 dark:border-gray-600 dark:bg-gray-900"
            >
              <option value="success">{t("test.success", "Success")}</option>
              <option value="fail">{t("test.fail", "Server error (503)")}</option>
              <option value="timeout">{t("test.timeout", "Timeout (10 s)")}</option>
            </select>

            <span className="text-gray-500 dark:text-gray-400">
              {t("test.pending", "Waiting in queue")}: {pendingCount}
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
