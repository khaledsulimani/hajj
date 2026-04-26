"use client";

import React, { useRef, useState, useCallback } from "react";
import Button from "@/components/ui/Button";

interface CameraCaptureProps {
  label: string;
  onCapture: (blob: Blob, hash: string) => void;
  preview?: string | null; // existing object URL
  disabled?: boolean;
}

/** Compute SHA-256 hash of a Blob using the Web Crypto API */
async function sha256Blob(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default function CameraCapture({
  label,
  onCapture,
  preview,
  disabled = false,
}: CameraCaptureProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setProcessing(true);
      setError(null);

      try {
        // Dynamic import for browser-image-compression (client-side only)
        const imageCompression = (await import("browser-image-compression"))
          .default;
        const compressed = await imageCompression(file, {
          maxSizeMB: 0.3,
          maxWidthOrHeight: 800,
          useWebWorker: true,
        });

        const hash = await sha256Blob(compressed);
        onCapture(compressed, hash);
      } catch {
        setError("فشل في معالجة الصورة. حاول مرة أخرى");
      } finally {
        setProcessing(false);
        // Reset input so the same file can be re-selected if retaking
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [onCapture]
  );

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-[#1a2b3c]">{label}</label>

      {/* Preview area */}
      <div
        className="relative w-full aspect-video bg-[#f2f5f9] rounded-2xl overflow-hidden border-2 border-dashed border-[#dde4ed] flex items-center justify-center"
        role="img"
        aria-label={preview ? `معاينة ${label}` : "لا توجد صورة"}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt={label}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center text-[#5e7a8e] p-4">
            <svg
              className="w-12 h-12 mx-auto mb-2 opacity-40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="text-sm">اضغط للالتقاط</span>
          </div>
        )}
      </div>

      {error && (
        <p className="text-red-600 text-sm" role="alert">
          {error}
        </p>
      )}

      {/* Hidden file input — forces live camera, no gallery */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled || processing}
        aria-hidden="true"
      />

      <Button
        variant={preview ? "secondary" : "primary"}
        size="md"
        loading={processing}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        fullWidth
      >
        {preview ? "إعادة الالتقاط" : "التقاط صورة"}
      </Button>
    </div>
  );
}
