import type { ScopeLockDatabase, AuditEvent, AppNotification } from "@/types/domain";
import { createSeedDatabase } from "@/data/mock-seed";
import { makeId } from "@/lib/utils";

const STORAGE_KEY = "scopelock_demo_db_v1";

let memoryDb: ScopeLockDatabase | null = null;

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadDb(): ScopeLockDatabase {
  if (memoryDb) return memoryDb;
  if (canUseStorage()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ScopeLockDatabase;
        if (parsed && Array.isArray(parsed.projects) && parsed.users?.pro && parsed.users?.client) {
          memoryDb = parsed;
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  const fresh = createSeedDatabase();
  memoryDb = fresh;
  saveDb(fresh);
  return fresh;
}

export function saveDb(db: ScopeLockDatabase): void {
  memoryDb = db;
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Quota or privacy-mode storage unavailable; stay in memory
    }
  }
}

export function resetDemoDb(): ScopeLockDatabase {
  const fresh = createSeedDatabase();
  saveDb(fresh);
  return fresh;
}

export function appendAudit(
  db: ScopeLockDatabase,
  entry: Omit<AuditEvent, "id" | "createdAt">
): void {
  db.auditEvents.unshift({
    ...entry,
    id: makeId("aud"),
    createdAt: new Date().toISOString(),
  });
}

export function pushNotification(
  db: ScopeLockDatabase,
  entry: Omit<AppNotification, "id" | "createdAt" | "read">
): void {
  db.notifications.unshift({
    ...entry,
    id: makeId("ntf"),
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export function delay(ms = 220): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
