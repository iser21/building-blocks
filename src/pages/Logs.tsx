import { FileText, Upload, Search, Filter } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared";
import { Link } from "react-router-dom";

export default function Logs() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Log Files</h1>
          <p className="text-muted-foreground">
            Manage and view uploaded log files
          </p>
        </div>
        <Button asChild>
          <Link to="/upload">
            <Upload className="h-4 w-4 mr-2" />
            Upload New
          </Link>
        </Button>
      </div>

      {/* Search and Filter Bar */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search log files..."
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

      {/* Log Files List */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>All Log Files</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<FileText className="h-8 w-8 text-muted-foreground" />}
            title="No log files yet"
            description="Upload your first log file to start analyzing security incidents"
            action={
              <Button asChild>
                <Link to="/upload">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Log Files
                </Link>
              </Button>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
