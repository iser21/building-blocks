import { useState } from "react";
import { format } from "date-fns";
import {
  Search,
  X,
  Filter,
  Calendar,
  AlertTriangle,
  Globe,
  ToggleLeft,
  ToggleRight,
  Save,
  Clock,
  Trash2,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useSearchStore, type SearchFilters } from "@/hooks/use-search-store";

const LOG_LEVELS = ["debug", "info", "warn", "error", "critical"];

interface SearchBarProps {
  onSearch: () => void;
}

export function SearchBar({ onSearch }: SearchBarProps) {
  const {
    query,
    setQuery,
    filters,
    setFilters,
    resetFilters,
    recentSearches,
    savedSearches,
    addRecentSearch,
    saveSearch,
    loadSavedSearch,
    deleteSavedSearch,
    clearRecentSearches,
  } = useSearchStore();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [searchName, setSearchName] = useState("");

  const handleSearch = () => {
    if (query.trim()) {
      addRecentSearch(query.trim());
    }
    onSearch();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleSaveSearch = () => {
    if (searchName.trim()) {
      saveSearch(searchName.trim());
      setSearchName("");
      setSaveDialogOpen(false);
    }
  };

  const toggleLogLevel = (level: string) => {
    const current = filters.logLevels;
    const updated = current.includes(level)
      ? current.filter((l) => l !== level)
      : [...current, level];
    setFilters({ logLevels: updated });
  };

  const activeFilterCount =
    filters.logLevels.length +
    (filters.dateRange.start ? 1 : 0) +
    (filters.dateRange.end ? 1 : 0) +
    filters.sources.length +
    filters.ipAddresses.length +
    (filters.useRegex ? 1 : 0);

  return (
    <Card className="bg-card border-border">
      <CardContent className="space-y-4 p-4">
        {/* Main Search Input */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={
                filters.useRegex
                  ? "Enter regex pattern..."
                  : "Search keywords, IP addresses, URLs..."
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="h-12 pl-12 font-mono text-lg"
            />
            {query && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 h-8 w-8 -translate-y-1/2 p-0"
                onClick={() => setQuery("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          <Button size="lg" className="h-12 px-6" onClick={handleSearch}>
            <Search className="mr-2 h-4 w-4" />
            Search
          </Button>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Regex Toggle */}
          <Button
            variant={filters.useRegex ? "default" : "outline"}
            size="sm"
            onClick={() => setFilters({ useRegex: !filters.useRegex })}
          >
            {filters.useRegex ? (
              <ToggleRight className="mr-2 h-4 w-4" />
            ) : (
              <ToggleLeft className="mr-2 h-4 w-4" />
            )}
            Regex
          </Button>

          {/* Date Range */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <Calendar className="mr-2 h-4 w-4" />
                {filters.dateRange.start || filters.dateRange.end
                  ? `${filters.dateRange.start ? format(filters.dateRange.start, "MMM d") : "Start"} - ${filters.dateRange.end ? format(filters.dateRange.end, "MMM d") : "End"}`
                  : "Date Range"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <div className="flex">
                <div className="border-r p-2">
                  <p className="mb-2 text-center text-xs font-medium text-muted-foreground">
                    Start Date
                  </p>
                  <CalendarComponent
                    mode="single"
                    selected={filters.dateRange.start ?? undefined}
                    onSelect={(date) =>
                      setFilters({
                        dateRange: { ...filters.dateRange, start: date ?? null },
                      })
                    }
                    className="pointer-events-auto"
                  />
                </div>
                <div className="p-2">
                  <p className="mb-2 text-center text-xs font-medium text-muted-foreground">
                    End Date
                  </p>
                  <CalendarComponent
                    mode="single"
                    selected={filters.dateRange.end ?? undefined}
                    onSelect={(date) =>
                      setFilters({
                        dateRange: { ...filters.dateRange, end: date ?? null },
                      })
                    }
                    className="pointer-events-auto"
                  />
                </div>
              </div>
              {(filters.dateRange.start || filters.dateRange.end) && (
                <div className="border-t p-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      setFilters({ dateRange: { start: null, end: null } })
                    }
                  >
                    Clear Dates
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>

          {/* Log Level Filter */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <AlertTriangle className="mr-2 h-4 w-4" />
                Log Level
                {filters.logLevels.length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {filters.logLevels.length}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-48" align="start">
              <div className="space-y-2">
                {LOG_LEVELS.map((level) => (
                  <div key={level} className="flex items-center space-x-2">
                    <Checkbox
                      id={`level-${level}`}
                      checked={filters.logLevels.includes(level)}
                      onCheckedChange={() => toggleLogLevel(level)}
                    />
                    <Label
                      htmlFor={`level-${level}`}
                      className="cursor-pointer text-sm capitalize"
                    >
                      {level}
                    </Label>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* More Filters */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <Filter className="mr-2 h-4 w-4" />
            More Filters
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {activeFilterCount}
              </Badge>
            )}
            <ChevronDown
              className={cn(
                "ml-2 h-3 w-3 transition-transform",
                filtersOpen && "rotate-180"
              )}
            />
          </Button>

          {/* Save Search */}
          <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Save className="mr-2 h-4 w-4" />
                Save Search
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Save Search</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="search-name">Search Name</Label>
                  <Input
                    id="search-name"
                    value={searchName}
                    onChange={(e) => setSearchName(e.target.value)}
                    placeholder="e.g., Failed Login Attempts"
                  />
                </div>
                <div className="rounded-lg bg-muted p-3 text-sm">
                  <p className="font-medium">Query:</p>
                  <p className="font-mono text-muted-foreground">
                    {query || "(empty)"}
                  </p>
                  {activeFilterCount > 0 && (
                    <p className="mt-2 text-muted-foreground">
                      + {activeFilterCount} filter(s)
                    </p>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveSearch}>Save</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Reset Filters */}
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <X className="mr-1 h-3 w-3" />
              Clear Filters
            </Button>
          )}
        </div>

        {/* Extended Filters */}
        <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
          <CollapsibleContent>
            <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    IP Addresses (comma-separated)
                  </Label>
                  <Input
                    placeholder="192.168.1.1, 10.0.0.1"
                    value={filters.ipAddresses.join(", ")}
                    onChange={(e) =>
                      setFilters({
                        ipAddresses: e.target.value
                          .split(",")
                          .map((ip) => ip.trim())
                          .filter(Boolean),
                      })
                    }
                    className="font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Sources (comma-separated)</Label>
                  <Input
                    placeholder="nginx, apache, syslog"
                    value={filters.sources.join(", ")}
                    onChange={(e) =>
                      setFilters({
                        sources: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Recent & Saved Searches */}
        {(recentSearches.length > 0 || savedSearches.length > 0) && (
          <div className="flex flex-wrap gap-4 border-t pt-4">
            {recentSearches.length > 0 && (
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    Recent
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={clearRecentSearches}
                  >
                    Clear
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {recentSearches.slice(0, 5).map((search, idx) => (
                    <Badge
                      key={idx}
                      variant="secondary"
                      className="cursor-pointer hover:bg-secondary/80"
                      onClick={() => setQuery(search)}
                    >
                      {search}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {savedSearches.length > 0 && (
              <div className="flex-1 space-y-2">
                <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Save className="h-3 w-3" />
                  Saved
                </p>
                <div className="flex flex-wrap gap-1">
                  {savedSearches.map((search) => (
                    <Badge
                      key={search.id}
                      variant="outline"
                      className="group cursor-pointer gap-1 hover:bg-muted"
                      onClick={() => loadSavedSearch(search.id)}
                    >
                      {search.name}
                      <X
                        className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSavedSearch(search.id);
                        }}
                      />
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
