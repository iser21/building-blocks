import { useState, useEffect } from "react";
import { Wifi, WifiOff, Loader2, HardDrive, RefreshCw, CloudOff, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { useOfflineSync } from "@/hooks/use-offline-sync";
import { usePWA } from "@/hooks/use-pwa";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { formatDistanceToNow } from "date-fns";

interface StatusBarProps {
  className?: string;
}

export function StatusBar({ className }: StatusBarProps) {
  const { isOnline, isSyncing, pendingCount, lastSyncTime, storageUsage, forceSync } = useOfflineSync();
  const { isInstallable, isUpdateAvailable, install, update } = usePWA();

  const formatStorage = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <TooltipProvider>
      <div
        className={cn(
          "flex items-center gap-4 px-4 py-2 text-xs font-mono border-t border-border bg-card",
          className
        )}
      >
        {/* Online/Offline Status */}
        <div className="flex items-center gap-2">
          {isOnline ? (
            <>
              <div className="status-dot online" />
              <Wifi className="h-3 w-3 text-success" />
              <span className="text-muted-foreground">Online</span>
            </>
          ) : (
            <>
              <div className="status-dot offline" />
              <WifiOff className="h-3 w-3 text-destructive" />
              <span className="text-muted-foreground">Offline</span>
            </>
          )}
        </div>

        {/* Sync Status */}
        {isSyncing && (
          <div className="flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin text-primary" />
            <span className="text-muted-foreground">Syncing...</span>
          </div>
        )}

        {/* Pending Changes */}
        {pendingCount > 0 && !isSyncing && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={forceSync}
                className="flex items-center gap-2 text-warning hover:text-warning/80 transition-colors"
              >
                <CloudOff className="h-3 w-3" />
                <span>{pendingCount} pending</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Click to sync {pendingCount} pending changes</p>
            </TooltipContent>
          </Tooltip>
        )}

        {/* Last Sync Time */}
        {lastSyncTime && !isSyncing && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={forceSync}
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Synced {formatDistanceToNow(lastSyncTime, { addSuffix: true })}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Click to force sync</p>
            </TooltipContent>
          </Tooltip>
        )}

        {/* Storage indicator */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2 ml-auto">
              <HardDrive className="h-3 w-3 text-muted-foreground" />
              <span className="text-muted-foreground">
                {formatStorage(storageUsage.usage)} / {formatStorage(storageUsage.quota)}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>Local storage: {storageUsage.percentUsed.toFixed(1)}% used</p>
          </TooltipContent>
        </Tooltip>

        {/* Install PWA Button */}
        {isInstallable && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs"
            onClick={install}
          >
            <Download className="h-3 w-3 mr-1" />
            Install App
          </Button>
        )}

        {/* Update Available */}
        {isUpdateAvailable && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs text-primary"
            onClick={update}
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Update Available
          </Button>
        )}

        {/* Version */}
        <div className="text-muted-foreground">v1.0.0</div>
      </div>
    </TooltipProvider>
  );
}
