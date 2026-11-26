export default function TakePhoto() {
  return (
    <div className="w-full">
      <label
        htmlFor="file"
        className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-white p-4 transition-colors hover:border-blue-400 hover:bg-blue-50"
      >
        <span className="text-3xl">📷</span>
        <span className="text-sm font-medium text-gray-700">Take photo</span>
        <span className="text-xs text-gray-500">Click to take a photo</span>
      </label>

      <input
        type="file"
        id="file"
        name="file"
        accept="image/*"
        className="sr-only"
        // onChange={handleChange}
      />
    </div>
  );
}
