import { Search as SearchIcon, Filter, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared";

export default function Search() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Search</h1>
        <p className="text-muted-foreground">
          Advanced search across all log files and incidents
        </p>
      </div>

      {/* Search Bar */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex flex-col gap-4">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search using keywords, regex patterns, IP addresses..."
                className="pl-12 h-12 text-lg bg-secondary border-border font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Add Filters
              </Button>
              <Button variant="outline" size="sm">
                Date Range
              </Button>
              <Button variant="outline" size="sm">
                Log Level
              </Button>
              <Button variant="outline" size="sm">
                Source
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Searches */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Recent Searches
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<SearchIcon className="h-8 w-8 text-muted-foreground" />}
            title="No recent searches"
            description="Your search history will appear here"
          />
        </CardContent>
      </Card>
    </div>
  );
}
