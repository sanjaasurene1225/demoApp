import { useState } from "react";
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
      <div
        className="
        mx-auto
        flex
        w-full
        max-w-5xl
        flex-col
        gap-6
        rounded-xl
        border-2
        border-dashed
        border-gray-300
        bg-white
        p-6
      "
      >
        {/* Image Preview */}
        <div className="w-full min-w-0">
          <ImagePreview file={image} />
        </div>

        {/* Upload Options */}
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <PhotoUpload onImageSelect={handleImage} />
          <TakePhoto onImageSelect={handleImage} />
        </div>
      </div>
    </main>
  );
}

export default App;
