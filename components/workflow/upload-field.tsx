"use client";

import { UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

type UploadFieldProps = {
  accept: string;
  value: string;
  mediaType: "image" | "video";
  onChange: (url: string) => void;
};

export function UploadField({ accept, value, mediaType, onChange }: UploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mediaType", mediaType);

      const response = await fetch("/api/uploads/transloadit", { method: "POST", body: formData });
      const payload = (await response.json().catch(() => null)) as { error?: string; url?: string } | null;

      if (!response.ok || !payload?.url) {
        throw new Error(payload?.error ?? "Upload failed. Please check your Transloadit configuration.");
      }

      onChange(payload.url);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed. Please try again.";
      setError(message);
      onChange("");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="flex w-full items-center justify-center gap-2 rounded-md border border-white/10 bg-white/[0.045] px-3 py-2 text-xs text-white hover:bg-white/[0.075]"
        onClick={() => inputRef.current?.click()}
      >
        <UploadCloud className="h-4 w-4 text-violetEdge" />
        {uploading ? "Uploading..." : "Upload via Transloadit"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      {error ? <p className="text-[11px] text-danger">{error}</p> : null}
      {value && mediaType === "image" ? <img src={value} alt="Uploaded preview" className="max-h-36 w-full rounded-md object-cover" /> : null}
      {value && mediaType === "video" ? <video src={value} className="max-h-36 w-full rounded-md" controls /> : null}
    </div>
  );
}
