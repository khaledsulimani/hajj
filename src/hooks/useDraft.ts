"use client";

import { useState, useEffect, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  DraftTrip,
  saveDraft,
  getLatestDraft,
  deleteDraft,
} from "@/lib/indexeddb";

const EMPTY_DRAFT = (): DraftTrip => ({
  refId: uuidv4(),
  guideId: "",
  busNumber: "",
  routeFrom: "",
  routeTo: "",
  guideName: "",
  driverName: "",
  boardingBlob: null,
  arrivalBlob: null,
  boardingHash: null,
  arrivalHash: null,
  startLat: null,
  startLng: null,
  arrivalLat: null,
  arrivalLng: null,
  savedAt: new Date(),
});

export function useDraft(guideId: string) {
  const [draft, setDraft] = useState<DraftTrip>(EMPTY_DRAFT());
  const [boardingPreview, setBoardingPreview] = useState<string | null>(null);
  const [arrivalPreview, setArrivalPreview] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);

  // Restore draft on mount
  useEffect(() => {
    getLatestDraft().then((saved) => {
      if (saved && saved.guideId === guideId) {
        setDraft(saved);
        if (saved.boardingBlob) {
          setBoardingPreview(URL.createObjectURL(saved.boardingBlob));
        }
        if (saved.arrivalBlob) {
          setArrivalPreview(URL.createObjectURL(saved.arrivalBlob));
        }
        setRestored(true);
      }
    });
  }, [guideId]);

  // Persist draft whenever it changes
  const persist = useCallback(
    async (updated: DraftTrip) => {
      if (updated.guideId) {
        await saveDraft(updated);
      }
    },
    []
  );

  const updateField = useCallback(
    <K extends keyof DraftTrip>(field: K, value: DraftTrip[K]) => {
      setDraft((prev) => {
        const next = { ...prev, [field]: value };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const setBoardingPhoto = useCallback(
    (blob: Blob, hash: string, lat: number | null, lng: number | null) => {
      // Revoke previous preview URL
      if (boardingPreview) URL.revokeObjectURL(boardingPreview);
      const url = URL.createObjectURL(blob);
      setBoardingPreview(url);

      setDraft((prev) => {
        const next = {
          ...prev,
          boardingBlob: blob,
          boardingHash: hash,
          startLat: lat,
          startLng: lng,
        };
        persist(next);
        return next;
      });
    },
    [boardingPreview, persist]
  );

  const setArrivalPhoto = useCallback(
    (blob: Blob, hash: string, lat: number | null, lng: number | null) => {
      if (arrivalPreview) URL.revokeObjectURL(arrivalPreview);
      const url = URL.createObjectURL(blob);
      setArrivalPreview(url);

      setDraft((prev) => {
        const next = {
          ...prev,
          arrivalBlob: blob,
          arrivalHash: hash,
          arrivalLat: lat,
          arrivalLng: lng,
        };
        persist(next);
        return next;
      });
    },
    [arrivalPreview, persist]
  );

  const clearDraft = useCallback(async () => {
    await deleteDraft(draft.refId);
    if (boardingPreview) URL.revokeObjectURL(boardingPreview);
    if (arrivalPreview) URL.revokeObjectURL(arrivalPreview);
    const fresh = EMPTY_DRAFT();
    setDraft(fresh);
    setBoardingPreview(null);
    setArrivalPreview(null);
    setRestored(false);
  }, [draft.refId, boardingPreview, arrivalPreview]);

  const isDuplicatePhoto =
    !!draft.boardingHash &&
    !!draft.arrivalHash &&
    draft.boardingHash === draft.arrivalHash;

  return {
    draft,
    boardingPreview,
    arrivalPreview,
    restored,
    isDuplicatePhoto,
    updateField,
    setBoardingPhoto,
    setArrivalPhoto,
    clearDraft,
  };
}
