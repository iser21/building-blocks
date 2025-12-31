import { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  FileText,
  HardDrive,
  Hash,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { ParsedLogEntry, ParsedLogFile } from "@/lib/log-parser";

export type LogEntry = ParsedLogEntry;

function escapeRegExp(input: string) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const levelBadgeClass: Record<string, string> = {
  error: "bg-destructive/20 text-destructive border-destructive/30",
  warn: "bg-warning/20 text-warning border-warning/30",
  info: "bg-info/20 text-info border-info/30",
  debug: "bg-muted text-muted-foreground border-border",
  critical: "bg-destructive/20 text-destructive border-destructive/30",
};

export function LogEntryRow({
  entry,
  lineNumber,
  isExpanded,
  onToggleExpand,
  searchQuery,
}: {
  entry: LogEntry;
  lineNumber: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  searchQuery?: string;
}) {
  const [copied, setCopied] = useState(false);

  const highlight = (text: string) => {
    if (!searchQuery?.trim()) return text;
    const parts = text.split(new RegExp(`(${escapeRegExp(searchQuery)})`, "gi"));
    return parts.map((p, i) =>
      p.toLowerCase() === searchQuery.toLowerCase() ? (
        <mark key={i} className="rounded bg-warning/30 px-0.5 text-foreground">
          {p}
        </mark>
      ) : (
        p
      )
    );
  };

  const onCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(entry.rawContent);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={cn(
        "group border-b border-border/50 transition-colors hover:bg-muted/40",
        isExpanded && "bg-muted/25"
      )}
    >
      <div
        className="flex cursor-pointer items-start gap-2 px-3 py-1.5"
        onClick={onToggleExpand}
      >
        <span className="w-12 shrink-0 select-none text-right text-muted-foreground">
          {lineNumber}
        </span>
        <Button variant="ghost" size="sm" className="h-5 w-5 p-0">
          {isExpanded ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
        </Button>

        <Badge
          variant="outline"
          className={cn(
            "h-4 shrink-0 px-1.5 py-0 text-[10px]",
            levelBadgeClass[entry.level] ?? levelBadgeClass.debug
          )}
        >
          {entry.level.toUpperCase()}
        </Badge>

        {entry.timestamp && (
          <span className="shrink-0 text-muted-foreground">
            {new Date(entry.timestamp).toLocaleTimeString()}
          </span>
        )}

        <span className="flex-1 truncate">
          {highlight(entry.message || entry.rawContent)}
        </span>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-5 w-5 p-0 opacity-0 transition-opacity group-hover:opacity-100"
          onClick={onCopy}
          aria-label="Copy log entry"
        >
          {copied ? (
            <Check className="h-3 w-3 text-primary" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
        </Button>
      </div>

      {isExpanded && (
        <div className="space-y-2 pb-3 pl-20 pr-3">
          <div className="whitespace-pre-wrap break-all rounded bg-muted/50 p-2 text-xs">
            {highlight(entry.rawContent)}
          </div>
          {(entry.source || entry.ip) && (
            <div className="flex flex-wrap gap-2 text-xs">
              {entry.source && (
                <Badge variant="secondary">Source: {entry.source}</Badge>
              )}
              {entry.ip && <Badge variant="secondary">IP: {entry.ip}</Badge>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function LogViewer({ entries }: { entries: LogEntry[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedLines, setExpandedLines] = useState<Set<number>>(new Set());

  const filteredEntries = useMemo(() => {
    if (!searchQuery.trim()) return entries;
    const q = searchQuery.toLowerCase();
    return entries.filter(
      (e) =>
        e.rawContent.toLowerCase().includes(q) ||
        e.message?.toLowerCase().includes(q) ||
        e.source?.toLowerCase().includes(q)
    );
  }, [entries, searchQuery]);

  const toggleExpand = (line: number) => {
    setExpandedLines((prev) => {
      const next = new Set(prev);
      if (next.has(line)) next.delete(line);
      else next.add(line);
      return next;
    });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b bg-muted/30 p-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 pl-9"
          />
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 p-0"
              onClick={() => setSearchQuery("")}
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
        <span className="whitespace-nowrap text-sm text-muted-foreground">
          {filteredEntries.length} / {entries.length} entries
        </span>
      </div>

      <ScrollArea className="flex-1">
        <div className="font-mono text-xs">
          {filteredEntries.map((entry, idx) => (
            <LogEntryRow
              key={entry.id ?? String(idx)}
              entry={entry}
              lineNumber={idx + 1}
              isExpanded={expandedLines.has(idx + 1)}
              onToggleExpand={() => toggleExpand(idx + 1)}
              searchQuery={searchQuery}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileInfoPanel({
  file,
  onDelete,
}: {
  file: ParsedLogFile;
  onDelete?: () => void;
  onView?: () => void;
}) {
  const levelCounts = file.entries.reduce(
    (acc, entry) => {
      const level = entry.level || "unknown";
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <FileText className="h-5 w-5" />
          File Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Name:</span>
            <span className="truncate font-medium">{file.name}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <HardDrive className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Size:</span>
            <span className="font-medium">{formatBytes(file.size)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Hash className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Entries:</span>
            <span className="font-medium">{file.entries.length.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Format:</span>
            <Badge variant="outline">{file.format}</Badge>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Uploaded:</span>
            <span className="font-medium">{file.uploadedAt.toLocaleString()}</span>
          </div>
        </div>

        {Object.keys(levelCounts).length > 0 && (
          <div className="border-t pt-2">
            <h4 className="mb-2 text-sm font-medium">Log Levels</h4>
            <div className="flex flex-wrap gap-2">
              {Object.entries(levelCounts).map(([level, count]) => (
                <Badge key={level} variant="secondary" className="text-xs">
                  {level}: {count}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {onDelete && (
          <div className="border-t pt-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="w-full"
              onClick={onDelete}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete File
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function FileListItem({
  file,
  isSelected,
  onSelect,
  onDelete,
  onView,
}: {
  file: ParsedLogFile;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onView: () => void;
}) {
  return (
    <div
      className={cn(
        "group flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50",
        isSelected && "border-primary bg-muted"
      )}
      onClick={onSelect}
    >
      <FileText className="h-8 w-8 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{file.name}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{formatBytes(file.size)}</span>
          <span>•</span>
          <span>{file.entries.length} entries</span>
          <Badge variant="outline" className="px-1 py-0 text-[10px]">
            {file.format}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          onClick={(e) => {
            e.stopPropagation();
            onView();
          }}
          aria-label="View file"
        >
          <Eye className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label="Delete file"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
