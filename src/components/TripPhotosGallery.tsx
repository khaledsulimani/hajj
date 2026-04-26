"use client";

import { useEffect, useState, useCallback } from "react";

interface Photo {
  url: string | null;
  label: string;
  lat?: number | null;
  lng?: number | null;
}

export default function TripPhotosGallery({ photos }: { photos: Photo[] }) {
  // lightbox index is relative to the viewable (non-null) photos only
  const viewable = photos.filter((p) => p.url);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const close = useCallback(() => setLightbox(null), []);
  const prev = useCallback(
    () => setLightbox((i) => (i == null ? null : (i - 1 + viewable.length) % viewable.length)),
    [viewable.length]
  );
  const next = useCallback(
    () => setLightbox((i) => (i == null ? null : (i + 1) % viewable.length)),
    [viewable.length]
  );

  useEffect(() => {
    if (lightbox == null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, close, prev, next]);

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        {photos.map((photo, i) => {
          const viewableIdx = viewable.indexOf(photo);
          return (
            <div key={i} className="rk-card overflow-hidden flex flex-col">
              {/* Card header */}
              <div className="px-4 py-2.5 border-b border-[#dde4ed] bg-[#f2f5f9]">
                <span className="text-sm font-bold text-[#7a5820]">{photo.label}</span>
              </div>

              {/* Thumbnail or placeholder */}
              {photo.url ? (
                <button
                  onClick={() => setLightbox(viewableIdx)}
                  className="group relative w-full aspect-[4/3] bg-[#f2f5f9] flex items-center justify-center overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a88734]"
                  aria-label={`عرض ${photo.label}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={photo.label}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.04]"
                  />
                  {/* Hover overlay + zoom icon */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center">
                    <svg
                      className="w-9 h-9 text-white opacity-0 group-hover:opacity-90 drop-shadow-lg transition-opacity duration-200"
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}
                    >
                      <circle cx="11" cy="11" r="6" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.5 15.5 21 21M9 11h4M11 9v4" />
                    </svg>
                  </div>
                </button>
              ) : (
                <div className="w-full aspect-[4/3] bg-[#f2f5f9] flex items-center justify-center text-[#5e7a8e] text-sm">
                  لا توجد صورة
                </div>
              )}

              {/* GPS coords */}
              {photo.lat != null && (
                <p className="text-xs text-[#5e7a8e] px-3 py-2 flex items-center gap-1">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 flex-shrink-0">
                    <circle cx="12" cy="11" r="3" />
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
                  </svg>
                  {photo.lat.toFixed(5)}, {photo.lng?.toFixed(5)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Lightbox ─────────────────────────────────────────── */}
      {lightbox != null && (
        /* Backdrop — click outside to close */
        <div
          className="fixed inset-0 z-[999] bg-black/88 flex items-center justify-center"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label="عارض الصور"
        >
          {/* Close button */}
          <button
            className="absolute top-4 right-4 z-10 text-white/75 hover:text-white transition-colors rounded-full p-1"
            onClick={close}
            aria-label="إغلاق"
          >
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Prev arrow */}
          {viewable.length > 1 && (
            <button
              className="absolute left-3 z-10 text-white/70 hover:text-white transition-colors rounded-full bg-white/10 hover:bg-white/20 p-2"
              onClick={(e) => { e.stopPropagation(); prev(); }}
              aria-label="السابق"
            >
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Image container — stop click from closing */}
          <div
            className="flex flex-col items-center gap-3 max-w-[90vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={viewable[lightbox].url!}
              alt={viewable[lightbox].label}
              className="max-w-[88vw] max-h-[80vh] object-contain rounded-xl shadow-2xl"
            />
            <span className="text-white/85 text-sm font-semibold select-none">
              {viewable[lightbox].label}
              {viewable.length > 1 && (
                <span className="text-white/40 mr-2 text-xs">
                  ({lightbox + 1} / {viewable.length})
                </span>
              )}
            </span>
          </div>

          {/* Next arrow */}
          {viewable.length > 1 && (
            <button
              className="absolute right-3 z-10 text-white/70 hover:text-white transition-colors rounded-full bg-white/10 hover:bg-white/20 p-2"
              onClick={(e) => { e.stopPropagation(); next(); }}
              aria-label="التالي"
            >
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      )}
    </>
  );
}
