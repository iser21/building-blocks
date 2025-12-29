import { AlertTriangle, Filter, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, SeverityBadge } from "@/components/shared";

export default function Incidents() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Incidents</h1>
          <p className="text-muted-foreground">
            Security incidents and threat management
          </p>
        </div>
        <div className="flex gap-2">
          <SeverityBadge level="critical" />
          <SeverityBadge level="high" />
          <SeverityBadge level="medium" />
          <SeverityBadge level="low" />
        </div>
      </div>

      {/* Search and Filter */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search incidents..."
                className="pl-10 bg-secondary border-border font-mono"
              />
            </div>
            <Button variant="outline" className="shrink-0">
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Incidents List */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>All Incidents</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<AlertTriangle className="h-8 w-8 text-muted-foreground" />}
            title="No incidents detected"
            description="Run analysis on your log files to detect security incidents"
          />
        </CardContent>
      </Card>
    </div>
  );
}
