"use client";

import { useCallback } from "react";
import {
  SyncQueueItem,
  enqueueSync,
  getSyncQueue,
  dequeueSync,
  updateSyncAttempt,
} from "@/lib/indexeddb";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [2000, 5000, 10000];

async function executeSync(item: SyncQueueItem): Promise<boolean> {
  try {
    if (item.type === "create") {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });
      return res.ok || res.status === 200; // 200 = idempotent duplicate
    } else if (item.type === "update_status") {
      const { trip_id, ...rest } = item.payload as Record<string, unknown>;
      const res = await fetch(`/api/trips/${trip_id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rest),
      });
      return res.ok;
    }
    return false;
  } catch {
    return false;
  }
}

export function useSyncQueue() {
  const isOnline = useOnlineStatus();

  const flushQueue = useCallback(async () => {
    if (!isOnline) return;

    const queue = await getSyncQueue();
    for (const item of queue) {
      if (item.attempts >= MAX_ATTEMPTS) {
        // Give up after max attempts
        await dequeueSync(item.refId);
        continue;
      }

      // Exponential backoff check
      const backoff = BACKOFF_MS[Math.min(item.attempts, BACKOFF_MS.length - 1)];
      if (item.lastAttempt) {
        const elapsed = Date.now() - new Date(item.lastAttempt).getTime();
        if (elapsed < backoff) continue;
      }

      await updateSyncAttempt(item.refId);
      const success = await executeSync(item);
      if (success) {
        await dequeueSync(item.refId);
      }
    }
  }, [isOnline]);

  const addToQueue = useCallback(
    async (item: SyncQueueItem) => {
      await enqueueSync(item);
      // Try immediately if online
      if (isOnline) {
        await flushQueue();
      }
    },
    [isOnline, flushQueue]
  );

  return { addToQueue, flushQueue, isOnline };
}
