import { openDB, DBSchema, IDBPDatabase } from "idb";

export type DraftTrip = {
  refId: string;
  guideId: string;
  busNumber: string;
  routeFrom: string;
  routeTo: string;
  guideName: string;
  driverName: string;
  boardingBlob: Blob | null;
  arrivalBlob: Blob | null;
  boardingHash: string | null;
  arrivalHash: string | null;
  startLat: number | null;
  startLng: number | null;
  arrivalLat: number | null;
  arrivalLng: number | null;
  offlineId?: string; // server-assigned trip ID after successful boarding POST
  savedAt: Date;
};

export type SyncQueueItem = {
  refId: string;
  payload: Record<string, unknown>;
  attempts: number;
  lastAttempt: Date | null;
  type: "create" | "update_status";
};

interface HajjDB extends DBSchema {
  draft_trips: {
    key: string;
    value: DraftTrip;
  };
  sync_queue: {
    key: string;
    value: SyncQueueItem;
  };
}

const DB_NAME = "hajj-transport";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<HajjDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<HajjDB>> {
  if (!dbPromise) {
    dbPromise = openDB<HajjDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("draft_trips")) {
          db.createObjectStore("draft_trips", { keyPath: "refId" });
        }
        if (!db.objectStoreNames.contains("sync_queue")) {
          db.createObjectStore("sync_queue", { keyPath: "refId" });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveDraft(draft: DraftTrip): Promise<void> {
  const db = await getDB();
  await db.put("draft_trips", { ...draft, savedAt: new Date() });
}

export async function loadDraft(refId: string): Promise<DraftTrip | undefined> {
  const db = await getDB();
  return db.get("draft_trips", refId);
}

export async function getLatestDraft(): Promise<DraftTrip | undefined> {
  const db = await getDB();
  const all = await db.getAll("draft_trips");
  if (!all.length) return undefined;
  return all.sort(
    (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
  )[0];
}

export async function deleteDraft(refId: string): Promise<void> {
  const db = await getDB();
  await db.delete("draft_trips", refId);
}

export async function enqueueSync(item: SyncQueueItem): Promise<void> {
  const db = await getDB();
  await db.put("sync_queue", item);
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDB();
  return db.getAll("sync_queue");
}

export async function dequeueSync(refId: string): Promise<void> {
  const db = await getDB();
  await db.delete("sync_queue", refId);
}

export async function updateSyncAttempt(refId: string): Promise<void> {
  const db = await getDB();
  const item = await db.get("sync_queue", refId);
  if (item) {
    await db.put("sync_queue", {
      ...item,
      attempts: item.attempts + 1,
      lastAttempt: new Date(),
    });
  }
}
