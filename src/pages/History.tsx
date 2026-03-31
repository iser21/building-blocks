import { useState, useEffect } from "react";
import { History as HistoryIcon, FileText, BarChart3, Shield, AlertTriangle, Upload, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type SeverityLevel = "critical" | "high" | "medium" | "low" | "info";
import { EmptyState, LoadingSpinner, SeverityBadge } from "@/components/shared";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { formatDistanceToNow } from "date-fns";

interface ActivityItem {
  id: string;
  type: "upload" | "analysis" | "incident";
  title: string;
  description: string;
  severity?: string;
  timestamp: string;
}

export default function History() {
  const { session } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [fileCount, setFileCount] = useState(0);
  const [analysisCount, setAnalysisCount] = useState(0);
  const [incidentCount, setIncidentCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    if (!session?.user?.id) return;
    setLoading(true);

    const userId = session.user.id;

    const [filesRes, analysesRes, incidentsRes] = await Promise.all([
      supabase
        .from("log_files")
        .select("id, filename, created_at, entry_count, status")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("analysis_results")
        .select("id, created_at, threat_score, suspicious_entries, total_entries, analysis_summary")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("incidents")
        .select("id, title, severity, status, created_at, description")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const files = filesRes.data || [];
    const analyses = analysesRes.data || [];
    const incidents = incidentsRes.data || [];

    setFileCount(files.length);
    setAnalysisCount(analyses.length);
    setIncidentCount(incidents.length);

    const items: ActivityItem[] = [
      ...files.map((f) => ({
        id: `file-${f.id}`,
        type: "upload" as const,
        title: `Uploaded ${f.filename}`,
        description: `${f.entry_count} entries • Status: ${f.status}`,
        timestamp: f.created_at,
      })),
      ...analyses.map((a) => ({
        id: `analysis-${a.id}`,
        type: "analysis" as const,
        title: `Analysis completed`,
        description: `Threat score: ${a.threat_score}/100 • ${a.suspicious_entries} suspicious of ${a.total_entries} entries`,
        severity: a.threat_score >= 70 ? "high" : a.threat_score >= 40 ? "medium" : "low",
        timestamp: a.created_at,
      })),
      ...incidents.map((i) => ({
        id: `incident-${i.id}`,
        type: "incident" as const,
        title: i.title,
        description: i.description || `Status: ${i.status}`,
        severity: i.severity,
        timestamp: i.created_at,
      })),
    ];

    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    setActivities(items);
    setLoading(false);
  };

  useEffect(() => {
    fetchHistory();

    if (!session?.user?.id) return;

    // Real-time subscriptions for all three tables
    const channel = supabase
      .channel(`history:${session.user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "log_files", filter: `user_id=eq.${session.user.id}` }, () => fetchHistory())
      .on("postgres_changes", { event: "*", schema: "public", table: "analysis_results", filter: `user_id=eq.${session.user.id}` }, () => fetchHistory())
      .on("postgres_changes", { event: "*", schema: "public", table: "incidents", filter: `user_id=eq.${session.user.id}` }, () => fetchHistory())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id]);

  const getActivityIcon = (type: ActivityItem["type"]) => {
    switch (type) {
      case "upload": return <Upload className="h-4 w-4 text-primary" />;
      case "analysis": return <BarChart3 className="h-4 w-4 text-info" />;
      case "incident": return <AlertTriangle className="h-4 w-4 text-warning" />;
    }
  };

  const getActivityBadge = (type: ActivityItem["type"]) => {
    switch (type) {
      case "upload": return <Badge variant="secondary" className="text-xs">Upload</Badge>;
      case "analysis": return <Badge variant="outline" className="text-xs">Analysis</Badge>;
      case "incident": return <Badge className="text-xs bg-warning/20 text-warning border-warning/30">Incident</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">History</h1>
          <p className="text-muted-foreground">
            View past uploads, analyses, and activities
          </p>
        </div>
        <Button onClick={fetchHistory} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-primary" />
              Files Processed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-foreground">{fileCount}</div>
            <p className="text-sm text-muted-foreground mt-1">Total log files uploaded</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-5 w-5 text-info" />
              Analyses Run
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-foreground">{analysisCount}</div>
            <p className="text-sm text-muted-foreground mt-1">Total security analyses</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-5 w-5 text-warning" />
              Incidents Created
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-foreground">{incidentCount}</div>
            <p className="text-sm text-muted-foreground mt-1">Total incidents detected</p>
          </CardContent>
        </Card>
      </div>

      {/* Activity Timeline */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HistoryIcon className="h-5 w-5 text-primary" />
            Activity Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="lg" />
            </div>
          ) : activities.length === 0 ? (
            <EmptyState
              icon={<HistoryIcon className="h-8 w-8 text-muted-foreground" />}
              title="No activity yet"
              description="Upload log files and run analyses to see your activity history"
            />
          ) : (
            <div className="space-y-3">
              {activities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                >
                  <div className="mt-1">{getActivityIcon(activity.type)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {getActivityBadge(activity.type)}
                      {activity.severity && <SeverityBadge level={activity.severity as SeverityLevel} />}
                    </div>
                    <h4 className="font-medium text-foreground text-sm truncate">{activity.title}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-1">{activity.description}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
