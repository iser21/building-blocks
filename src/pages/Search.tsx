import { useState, useCallback, useEffect } from "react";
import { Search as SearchIcon, FileText } from "lucide-react";
import { EmptyState } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useLogStore } from "@/hooks/use-log-store";
import { useSearchStore, type SearchResult } from "@/hooks/use-search-store";
import { SearchBar, SearchResults, ExportPanel } from "@/components/search";
import { validateRegex, searchRateLimiter } from "@/lib/validation";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { AnalysisResult, Anomaly, ThreatLevel, AnomalyCategory, TimelineDataPoint } from "@/lib/analysis-types";

export default function Search() {
  const navigate = useNavigate();
  const { files } = useLogStore();
  const { query, filters, results, setResults, isSearching, setIsSearching } = useSearchStore();
  const [hasSearched, setHasSearched] = useState(false);

  const performSearch = useCallback(() => {
    if (!query.trim() && filters.logLevels.length === 0 && !filters.dateRange.start) {
      setResults([]);
      return;
    }

    // Rate limiting check
    if (!searchRateLimiter.canMakeRequest()) {
      const waitTime = Math.ceil(searchRateLimiter.getTimeUntilNextRequest() / 1000);
      toast.error(`Please wait ${waitTime} seconds before searching again`);
      return;
    }

    // Validate regex if enabled
    if (filters.useRegex && query.trim()) {
      const regexValidation = validateRegex(query);
      if (!regexValidation.valid) {
        toast.error(regexValidation.error || 'Invalid regex pattern');
        return;
      }
    }

    setIsSearching(true);
    setHasSearched(true);

    // Use requestIdleCallback for better performance
    const searchTask = () => {
      const searchResults: SearchResult[] = [];

      files.forEach((file) => {
        file.entries.forEach((entry, idx) => {
          // Apply filters
          if (filters.logLevels.length > 0 && !filters.logLevels.includes(entry.level)) {
            return;
          }

          if (filters.dateRange.start && entry.timestamp) {
            if (new Date(entry.timestamp) < filters.dateRange.start) return;
          }
          if (filters.dateRange.end && entry.timestamp) {
            if (new Date(entry.timestamp) > filters.dateRange.end) return;
          }

          if (filters.ipAddresses.length > 0 && entry.ip) {
            if (!filters.ipAddresses.some((ip) => entry.ip?.includes(ip))) return;
          }

          // Text search
          let matches = false;
          if (query.trim()) {
            if (filters.useRegex) {
              try {
                const regex = new RegExp(query, "gi");
                matches = regex.test(entry.rawContent) || regex.test(entry.message);
              } catch {
                matches = false;
              }
            } else {
              const q = query.toLowerCase();
              matches =
                entry.rawContent.toLowerCase().includes(q) ||
                entry.message.toLowerCase().includes(q) ||
                (entry.ip?.toLowerCase().includes(q) ?? false) ||
                (entry.url?.toLowerCase().includes(q) ?? false);
            }
          } else {
            // If no query but filters are applied, include the entry
            matches = true;
          }

          if (matches) {
            const prevEntry = idx > 0 ? file.entries[idx - 1] : null;
            const nextEntry = idx < file.entries.length - 1 ? file.entries[idx + 1] : null;

            searchResults.push({
              fileId: file.id,
              fileName: file.name,
              entryId: entry.id,
              lineNumber: entry.lineNumber,
              content: entry.rawContent,
              timestamp: entry.timestamp,
              level: entry.level,
              matchedText: query,
              context: {
                before: prevEntry?.rawContent.substring(0, 100) ?? "",
                after: nextEntry?.rawContent.substring(0, 100) ?? "",
              },
            });
          }
        });
      });

      setResults(searchResults.slice(0, 500)); // Limit results
      setIsSearching(false);
    };

    // Use requestIdleCallback if available, otherwise setTimeout
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(searchTask, { timeout: 500 });
    } else {
      setTimeout(searchTask, 50);
    }
  }, [query, filters, files, setResults, setIsSearching]);

  const handleViewInFile = (fileId: string, lineNumber: number) => {
    // Navigate to logs page with the file selected
    navigate(`/logs?file=${fileId}&line=${lineNumber}`);
  };

  if (files.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Search</h1>
          <p className="text-muted-foreground">
            Advanced search across all log files and incidents
          </p>
        </div>
        <div className="flex items-center justify-center min-h-[400px]">
          <EmptyState
            icon={<FileText className="h-12 w-12 text-muted-foreground" />}
            title="No log files to search"
            description="Upload log files first to use the search functionality"
            action={
              <Button asChild>
                <Link to="/upload">
                  <FileText className="mr-2 h-4 w-4" />
                  Upload Logs
                </Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Search</h1>
        <p className="text-muted-foreground">
          Advanced search across all log files with regex support
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr,280px]">
        <div className="space-y-6">
          <SearchBar onSearch={performSearch} />

          {hasSearched && (
            <SearchResults
              results={results}
              query={query}
              isSearching={isSearching}
              onViewInFile={handleViewInFile}
            />
          )}

          {hasSearched && !isSearching && results.length === 0 && (
            <EmptyState
              icon={<SearchIcon className="h-12 w-12 text-muted-foreground" />}
              title="No results found"
              description="Try adjusting your search query or filters"
            />
          )}
        </div>

        <div>
          <ExportPanel files={files} />
        </div>
      </div>
    </div>
  );
}
