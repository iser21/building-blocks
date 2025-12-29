import { cn } from "@/lib/utils";

type SeverityLevel = "critical" | "high" | "medium" | "low" | "info";

interface SeverityBadgeProps {
  level: SeverityLevel;
  className?: string;
}

const severityConfig: Record<SeverityLevel, { label: string; className: string }> = {
  critical: {
    label: "Critical",
    className: "bg-destructive text-destructive-foreground",
  },
  high: {
    label: "High",
    className: "bg-warning text-warning-foreground",
  },
  medium: {
    label: "Medium",
    className: "bg-info text-info-foreground",
  },
  low: {
    label: "Low",
    className: "bg-muted text-muted-foreground",
  },
  info: {
    label: "Info",
    className: "bg-secondary text-secondary-foreground",
  },
};

export function SeverityBadge({ level, className }: SeverityBadgeProps) {
  const config = severityConfig[level];

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium font-mono uppercase tracking-wide",
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  );
}

type LogLevel = "error" | "warn" | "info" | "debug" | "success";

interface LogLevelBadgeProps {
  level: LogLevel;
  className?: string;
}

const logLevelConfig: Record<LogLevel, { label: string; className: string }> = {
  error: {
    label: "ERROR",
    className: "text-log-error border-log-error",
  },
  warn: {
    label: "WARN",
    className: "text-log-warning border-log-warning",
  },
  info: {
    label: "INFO",
    className: "text-log-info border-log-info",
  },
  debug: {
    label: "DEBUG",
    className: "text-log-debug border-log-debug",
  },
  success: {
    label: "SUCCESS",
    className: "text-log-success border-log-success",
  },
};

export function LogLevelBadge({ level, className }: LogLevelBadgeProps) {
  const config = logLevelConfig[level];

  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 rounded border text-xs font-mono uppercase",
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  );
}
