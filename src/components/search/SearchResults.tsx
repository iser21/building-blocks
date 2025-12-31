import { FileText, ExternalLink, Copy, Check, MapPin, Clock } from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { SearchResult } from "@/hooks/use-search-store";

interface SearchResultsProps {
  results: SearchResult[];
  query: string;
  isSearching: boolean;
  onViewInFile: (fileId: string, lineNumber: number) => void;
}

const levelColors: Record<string, string> = {
  error: "bg-destructive/20 text-destructive border-destructive/30",
  critical: "bg-destructive/20 text-destructive border-destructive/30",
  warn: "bg-warning/20 text-warning border-warning/30",
  info: "bg-info/20 text-info border-info/30",
  debug: "bg-muted text-muted-foreground border-border",
};

function highlightMatch(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  try {
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="rounded bg-warning/40 px-0.5 text-foreground">
          {part}
        </mark>
      ) : (
        part
      )
    );
  } catch {
    return text;
  }
}

function SearchResultItem({
  result,
  query,
  onViewInFile,
}: {
  result: SearchResult;
  query: string;
  onViewInFile: (fileId: string, lineNumber: number) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group rounded-lg border bg-card p-4 transition-colors hover:bg-muted/30">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs">
            <FileText className="mr-1 h-3 w-3" />
            {result.fileName}
          </Badge>
          <Badge variant="secondary" className="font-mono text-xs">
            Line {result.lineNumber}
          </Badge>
          <Badge
            variant="outline"
            className={cn("text-xs", levelColors[result.level] ?? levelColors.debug)}
          >
            {result.level.toUpperCase()}
          </Badge>
        </div>
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={handleCopy}>
            {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => onViewInFile(result.fileId, result.lineNumber)}
          >
            <ExternalLink className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Context and Content */}
      <div className="space-y-1 font-mono text-xs">
        {result.context.before && (
          <div className="text-muted-foreground/60">{result.context.before}</div>
        )}
        <div className="rounded bg-muted/50 p-2">{highlightMatch(result.content, query)}</div>
        {result.context.after && (
          <div className="text-muted-foreground/60">{result.context.after}</div>
        )}
      </div>

      {/* Metadata */}
      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        {result.timestamp && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {new Date(result.timestamp).toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
}

export function SearchResults({ results, query, isSearching, onViewInFile }: SearchResultsProps) {
  if (isSearching) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span className="text-muted-foreground">Searching...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (results.length === 0) {
    return null;
  }

  // Group results by file
  const groupedResults = results.reduce(
    (acc, result) => {
      if (!acc[result.fileId]) {
        acc[result.fileId] = { fileName: result.fileName, results: [] };
      }
      acc[result.fileId].results.push(result);
      return acc;
    },
    {} as Record<string, { fileName: string; results: SearchResult[] }>
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <span>
            Found {results.length} result{results.length !== 1 && "s"}
          </span>
          <Badge variant="secondary">{Object.keys(groupedResults).length} file(s)</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="max-h-[600px]">
          <div className="space-y-6 p-4 pt-0">
            {Object.entries(groupedResults).map(([fileId, { fileName, results: fileResults }]) => (
              <div key={fileId}>
                <div className="mb-2 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{fileName}</span>
                  <Badge variant="outline" className="text-xs">
                    {fileResults.length}
                  </Badge>
                </div>
                <div className="space-y-2">
                  {fileResults.map((result, idx) => (
                    <SearchResultItem
                      key={`${result.entryId}-${idx}`}
                      result={result}
                      query={query}
                      onViewInFile={onViewInFile}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
