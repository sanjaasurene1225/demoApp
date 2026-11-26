import React, { useState } from "react";
import "./App.css";
import ImagePreview from "./components/ImagePreview";
import PhotoUpload from "./components/PhotoUpload";
import TakePhoto from "./components/TakePhoto";

function App() {
  const [image, setImage] = useState<File | null>(null);

  const handleImage = (file: File) => {
    setImage(file);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <div className="mx-auto flex h-[500px] w-full max-w-2xl flex-col gap-4 rounded-lg border-2 border-dashed border-gray-300 bg-white p-4">
        <div className="min-h-0 flex-1">
          <ImagePreview file={image} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <PhotoUpload onImageSelect={handleImage} />
          <TakePhoto />
        </div>
      </div>
    </main>
  );
}

export default App;
