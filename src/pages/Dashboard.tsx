import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  AlertTriangle,
  Shield,
  Activity,
  TrendingUp,
  Clock,
  Upload,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useLogStore } from "@/hooks/use-log-store";
import { useIncidents } from "@/hooks/use-incidents";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { SeverityBadge } from "@/components/shared";
import { formatDistanceToNow } from "date-fns";

export default function Dashboard() {
  const { files } = useLogStore();
  const { incidents } = useIncidents();
  const { user, loading: authLoading } = useAuth();
  const [analysisCompletedCount, setAnalysisCompletedCount] = useState<number>(0);
  const [latestThreatScore, setLatestThreatScore] = useState<number | null>(null);
  const [recentAnalyses, setRecentAnalyses] = useState<any[]>([]);

  useEffect(() => {
    if (authLoading || !user) return;

    let cancelled = false;

    const loadAnalysis = async () => {
      const { data, error } = await supabase
        .from("analysis_results")
        .select("*")
        .order("created_at", { ascending: false });

      if (cancelled || error) return;
      setAnalysisCompletedCount(data?.length || 0);
      setLatestThreatScore(data?.[0]?.threat_score ?? null);
      setRecentAnalyses(data?.slice(0, 5) || []);
    };

    loadAnalysis();

    const channel = supabase
      .channel(`dashboard-analysis:${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "analysis_results", filter: `user_id=eq.${user.id}` },
        () => {
          loadAnalysis();
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [authLoading, user?.id]);

  const activeIncidents = useMemo(
    () => incidents.filter((i) => i.status !== "resolved" && i.status !== "closed").length,
    [incidents]
  );

  const securityScoreDisplay = latestThreatScore === null ? "--" : String(100 - Math.min(100, latestThreatScore));

  const stats = [
    {
      title: "Total Log Files",
      value: String(files.length),
      description: "Uploaded files",
      icon: FileText,
      trend: null,
    },
    {
      title: "Active Incidents",
      value: String(activeIncidents),
      description: "Detected threats",
      icon: AlertTriangle,
      trend: null,
    },
    {
      title: "Analysis Completed",
      value: String(analysisCompletedCount),
      description: "Processed logs",
      icon: Activity,
      trend: null,
    },
    {
      title: "Security Score",
      value: securityScoreDisplay,
      description: "Overall status",
      icon: Shield,
      trend: null,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Security incident detection and log analysis overview
          </p>
        </div>
        <Button asChild>
          <Link to="/upload">
            <Upload className="h-4 w-4 mr-2" />
            Upload Logs
          </Link>
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground font-mono">
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentAnalyses.length === 0 && incidents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <Activity className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No recent activity</p>
                <p className="text-xs text-muted-foreground mt-1">Upload log files to start analyzing</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentAnalyses.map((a) => (
                  <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Activity className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">Analysis completed</p>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                        {a.analysis_summary || `Threat score: ${a.threat_score}, ${a.suspicious_entries} anomalies`}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <span className={`text-xs font-mono font-bold shrink-0 ${
                      a.threat_score >= 70 ? 'text-destructive' :
                      a.threat_score >= 40 ? 'text-warning' : 'text-primary'
                    }`}>
                      {a.threat_score}/100
                    </span>
                  </div>
                ))}
                {incidents.slice(0, Math.max(0, 5 - recentAnalyses.length)).map((inc) => (
                  <div key={inc.id} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                    <div className="h-8 w-8 rounded-full bg-destructive/10 flex items-center justify-center shrink-0 mt-0.5">
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{inc.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(inc.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <SeverityBadge level={inc.severity} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Threat Overview */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Threat Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            {incidents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <Shield className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No threats detected</p>
                <p className="text-xs text-muted-foreground mt-1">System is secure</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Severity breakdown */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Critical", count: incidents.filter(i => i.severity === "critical").length, color: "text-destructive", bg: "bg-destructive/10" },
                    { label: "High", count: incidents.filter(i => i.severity === "high").length, color: "text-warning", bg: "bg-warning/10" },
                    { label: "Medium", count: incidents.filter(i => i.severity === "medium").length, color: "text-info", bg: "bg-info/10" },
                    { label: "Low", count: incidents.filter(i => i.severity === "low").length, color: "text-muted-foreground", bg: "bg-muted" },
                  ].map((item) => (
                    <div key={item.label} className={`p-3 rounded-lg ${item.bg}`}>
                      <div className={`text-xl font-bold font-mono ${item.color}`}>{item.count}</div>
                      <div className="text-xs text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>

                {/* Status breakdown */}
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Open</span>
                    <span className="font-mono font-medium text-foreground">
                      {incidents.filter(i => i.status === "open").length}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Investigating</span>
                    <span className="font-mono font-medium text-foreground">
                      {incidents.filter(i => i.status === "investigating").length}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Resolved</span>
                    <span className="font-mono font-medium text-foreground">
                      {incidents.filter(i => i.status === "resolved").length}
                    </span>
                  </div>
                </div>

                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link to="/incidents">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    View All Incidents
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Start Guide */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Getting Started</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-secondary">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <span className="text-primary font-mono font-bold">1</span>
              </div>
              <div>
                <h4 className="font-medium text-foreground">Upload Logs</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Import log files from your systems
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-lg bg-secondary">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <span className="text-primary font-mono font-bold">2</span>
              </div>
              <div>
                <h4 className="font-medium text-foreground">Analyze</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  ML-powered anomaly detection runs automatically
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-lg bg-secondary">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <span className="text-primary font-mono font-bold">3</span>
              </div>
              <div>
                <h4 className="font-medium text-foreground">Investigate</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Review incidents and generate reports
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
