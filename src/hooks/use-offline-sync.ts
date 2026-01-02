import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './use-auth';
import { supabase } from '@/integrations/supabase/client';
import {
  getSyncQueue,
  removeSyncQueueItem,
  updateSyncQueueRetry,
  getPendingSyncFiles,
  saveLogFileOffline,
  addToSyncQueue,
  getStorageEstimate,
} from '@/lib/indexed-db';
import { toast } from 'sonner';

interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncTime: Date | null;
  storageUsage: {
    usage: number;
    quota: number;
    percentUsed: number;
  };
}

export function useOfflineSync() {
  const { user } = useAuth();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isOnline: navigator.onLine,
    isSyncing: false,
    pendingCount: 0,
    lastSyncTime: null,
    storageUsage: { usage: 0, quota: 0, percentUsed: 0 },
  });

  // Update online status
  useEffect(() => {
    const handleOnline = () => {
      setSyncStatus(prev => ({ ...prev, isOnline: true }));
      // Trigger sync when coming back online
      syncPendingChanges();
    };

    const handleOffline = () => {
      setSyncStatus(prev => ({ ...prev, isOnline: false }));
      toast.info('You are now offline. Changes will be synced when connection is restored.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Update storage estimate periodically
  useEffect(() => {
    const updateStorage = async () => {
      const estimate = await getStorageEstimate();
      setSyncStatus(prev => ({ ...prev, storageUsage: estimate }));
    };

    updateStorage();
    const interval = setInterval(updateStorage, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, []);

  // Update pending count
  const updatePendingCount = useCallback(async () => {
    const queue = await getSyncQueue();
    const pendingFiles = await getPendingSyncFiles();
    setSyncStatus(prev => ({
      ...prev,
      pendingCount: queue.length + pendingFiles.length,
    }));
  }, []);

  useEffect(() => {
    updatePendingCount();
  }, [updatePendingCount]);

  // Sync pending changes
  const syncPendingChanges = useCallback(async () => {
    if (!navigator.onLine || !user) return;

    setSyncStatus(prev => ({ ...prev, isSyncing: true }));

    try {
      const queue = await getSyncQueue();

      for (const item of queue) {
        try {
          switch (item.action) {
            case 'upload':
              if (item.resourceType === 'log-file') {
                const payload = item.payload as { filename: string; content: string; size: number };
                // Upload to Supabase storage
                const file = new Blob([payload.content], { type: 'text/plain' });
                const filePath = `${user.id}/${Date.now()}-${payload.filename}`;
                
                const { error: uploadError } = await supabase.storage
                  .from('log-files')
                  .upload(filePath, file);

                if (uploadError) throw uploadError;

                // Create log file record
                await supabase.from('log_files').insert({
                  user_id: user.id,
                  filename: payload.filename,
                  file_size: payload.size,
                  storage_path: filePath,
                  file_type: 'text/plain',
                  status: 'uploaded',
                });
              }
              break;

            case 'delete':
              if (item.resourceType === 'log-file') {
                await supabase.from('log_files')
                  .delete()
                  .eq('id', item.resourceId)
                  .eq('user_id', user.id);
              } else if (item.resourceType === 'incident') {
                await supabase.from('incidents')
                  .delete()
                  .eq('id', item.resourceId)
                  .eq('user_id', user.id);
              }
              break;

            case 'update':
              if (item.resourceType === 'incident') {
                const updatePayload = item.payload as Record<string, unknown>;
                await supabase.from('incidents')
                  .update(updatePayload)
                  .eq('id', item.resourceId)
                  .eq('user_id', user.id);
              }
              break;
          }

          // Remove from queue after successful sync
          await removeSyncQueueItem(item.id);
        } catch (error) {
          console.error(`Failed to sync item ${item.id}:`, error);
          
          // Increment retry count
          await updateSyncQueueRetry(item.id);
          
          // Remove if too many retries
          if (item.retryCount >= 3) {
            await removeSyncQueueItem(item.id);
            toast.error(`Failed to sync: ${item.resourceType} ${item.action}`);
          }
        }
      }

      // Sync pending files
      const pendingFiles = await getPendingSyncFiles();
      for (const file of pendingFiles) {
        await saveLogFileOffline(file.data, 'synced');
      }

      setSyncStatus(prev => ({
        ...prev,
        lastSyncTime: new Date(),
      }));

      await updatePendingCount();
      
      if (queue.length > 0) {
        toast.success('Changes synced successfully');
      }
    } catch (error) {
      console.error('Sync failed:', error);
      toast.error('Some changes failed to sync');
    } finally {
      setSyncStatus(prev => ({ ...prev, isSyncing: false }));
    }
  }, [user, updatePendingCount]);

  // Queue an action for offline sync
  const queueAction = useCallback(async (
    action: 'upload' | 'delete' | 'update',
    resourceType: 'log-file' | 'analysis' | 'incident',
    resourceId: string,
    payload: unknown
  ) => {
    await addToSyncQueue(action, resourceType, resourceId, payload);
    await updatePendingCount();

    if (navigator.onLine) {
      // Sync immediately if online
      syncPendingChanges();
    }
  }, [syncPendingChanges, updatePendingCount]);

  // Force sync
  const forceSync = useCallback(() => {
    if (navigator.onLine) {
      syncPendingChanges();
    } else {
      toast.error('Cannot sync while offline');
    }
  }, [syncPendingChanges]);

  return {
    ...syncStatus,
    queueAction,
    forceSync,
    updatePendingCount,
  };
}
