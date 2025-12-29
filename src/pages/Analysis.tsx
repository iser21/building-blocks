import { BarChart3, FileText, Play } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";
import { Link } from "react-router-dom";

export default function Analysis() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analysis</h1>
          <p className="text-muted-foreground">
            ML-powered security analysis and anomaly detection
          </p>
        </div>
        <Button disabled>
          <Play className="h-4 w-4 mr-2" />
          Run Analysis
        </Button>
      </div>

      {/* Analysis Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Analyses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">0</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Anomalies Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">0</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Average Confidence
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">--</div>
          </CardContent>
        </Card>
      </div>

      {/* Analysis Results */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Analysis Results</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<BarChart3 className="h-8 w-8 text-muted-foreground" />}
            title="No analysis results"
            description="Upload log files and run analysis to detect security anomalies"
            action={
              <Button asChild variant="outline">
                <Link to="/upload">
                  <FileText className="h-4 w-4 mr-2" />
                  Upload Logs First
                </Link>
              </Button>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
