"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import dynamic from "next/dynamic";

// In every search field, and used by few: loaded once a photo is chosen.
const PhotoSearchSheet = dynamic(() => import("./PhotoSearchSheet"));

/** The camera at the end of a search field: a photographed product instead of its name. */
export default function PhotoSearchButton() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<File | null>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label="Найти товар по фото"
        title="Найти по фото"
        className="absolute right-0.5 top-1/2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center text-green-700"
      >
        <Camera className="size-5" aria-hidden />
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          setPhoto(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      {photo && <PhotoSearchSheet photo={photo} onClose={() => setPhoto(null)} />}
    </>
  );
}
