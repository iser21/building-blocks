import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type { ParsedLogFile } from './log-parser';

interface ForensicsDB extends DBSchema {
  'log-files': {
    key: string;
    value: {
      id: string;
      data: ParsedLogFile;
      syncStatus: 'synced' | 'pending' | 'conflict';
      lastModified: number;
      serverVersion?: number;
    };
    indexes: { 'by-sync-status': string };
  };
  'analysis-cache': {
    key: string;
    value: {
      logFileId: string;
      result: unknown;
      timestamp: number;
    };
  };
  'pending-uploads': {
    key: string;
    value: {
      id: string;
      file: {
        name: string;
        content: string;
        size: number;
        type: string;
      };
      timestamp: number;
      retryCount: number;
    };
  };
  'sync-queue': {
    key: string;
    value: {
      id: string;
      action: 'upload' | 'delete' | 'update';
      resourceType: 'log-file' | 'analysis' | 'incident';
      resourceId: string;
      payload: unknown;
      timestamp: number;
      retryCount: number;
    };
  };
}

let dbInstance: IDBPDatabase<ForensicsDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<ForensicsDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<ForensicsDB>('forensics-offline-db', 1, {
    upgrade(db) {
      // Log files store
      const logFilesStore = db.createObjectStore('log-files', { keyPath: 'id' });
      logFilesStore.createIndex('by-sync-status', 'syncStatus');

      // Analysis cache store
      db.createObjectStore('analysis-cache', { keyPath: 'logFileId' });

      // Pending uploads store
      db.createObjectStore('pending-uploads', { keyPath: 'id' });

      // Sync queue store
      db.createObjectStore('sync-queue', { keyPath: 'id' });
    },
  });

  return dbInstance;
}

// Log Files Operations
export async function saveLogFileOffline(file: ParsedLogFile, syncStatus: 'synced' | 'pending' = 'synced') {
  const db = await getDB();
  await db.put('log-files', {
    id: file.id,
    data: file,
    syncStatus,
    lastModified: Date.now(),
  });
}

export async function getOfflineLogFile(id: string) {
  const db = await getDB();
  return db.get('log-files', id);
}

export async function getAllOfflineLogFiles() {
  const db = await getDB();
  return db.getAll('log-files');
}

export async function deleteOfflineLogFile(id: string) {
  const db = await getDB();
  await db.delete('log-files', id);
}

export async function getPendingSyncFiles() {
  const db = await getDB();
  return db.getAllFromIndex('log-files', 'by-sync-status', 'pending');
}

// Analysis Cache Operations
export async function cacheAnalysisResult(logFileId: string, result: unknown) {
  const db = await getDB();
  await db.put('analysis-cache', {
    logFileId,
    result,
    timestamp: Date.now(),
  });
}

export async function getCachedAnalysis(logFileId: string) {
  const db = await getDB();
  return db.get('analysis-cache', logFileId);
}

export async function clearAnalysisCache() {
  const db = await getDB();
  await db.clear('analysis-cache');
}

// Sync Queue Operations
export async function addToSyncQueue(
  action: 'upload' | 'delete' | 'update',
  resourceType: 'log-file' | 'analysis' | 'incident',
  resourceId: string,
  payload: unknown
) {
  const db = await getDB();
  const id = `${resourceType}-${resourceId}-${Date.now()}`;
  await db.add('sync-queue', {
    id,
    action,
    resourceType,
    resourceId,
    payload,
    timestamp: Date.now(),
    retryCount: 0,
  });
  return id;
}

export async function getSyncQueue() {
  const db = await getDB();
  return db.getAll('sync-queue');
}

export async function removeSyncQueueItem(id: string) {
  const db = await getDB();
  await db.delete('sync-queue', id);
}

export async function updateSyncQueueRetry(id: string) {
  const db = await getDB();
  const item = await db.get('sync-queue', id);
  if (item) {
    item.retryCount += 1;
    await db.put('sync-queue', item);
  }
}

// Storage quota management
export async function getStorageEstimate() {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    const estimate = await navigator.storage.estimate();
    return {
      usage: estimate.usage || 0,
      quota: estimate.quota || 0,
      percentUsed: estimate.quota ? ((estimate.usage || 0) / estimate.quota) * 100 : 0,
    };
  }
  return { usage: 0, quota: 0, percentUsed: 0 };
}

// Clear all offline data
export async function clearAllOfflineData() {
  const db = await getDB();
  await Promise.all([
    db.clear('log-files'),
    db.clear('analysis-cache'),
    db.clear('pending-uploads'),
    db.clear('sync-queue'),
  ]);
}
