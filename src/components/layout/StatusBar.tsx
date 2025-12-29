import { useState, useEffect } from "react";
import { Wifi, WifiOff, Loader2, HardDrive } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusBarProps {
  className?: string;
}

export function StatusBar({ className }: StatusBarProps) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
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

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="flex items-center gap-2">
          <Loader2 className="h-3 w-3 animate-spin text-primary" />
          <span className="text-muted-foreground">Processing...</span>
        </div>
      )}

      {/* Storage indicator */}
      <div className="flex items-center gap-2 ml-auto">
        <HardDrive className="h-3 w-3 text-muted-foreground" />
        <span className="text-muted-foreground">Local Storage: Active</span>
      </div>

      {/* Version */}
      <div className="text-muted-foreground">v1.0.0</div>
    </div>
  );
}
