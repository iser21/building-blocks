import { useState, useMemo, useCallback } from "react";
import { Play, FileText, RefreshCw, AlertTriangle, AlertCircle, Shield, ArrowRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";
import { Link } from "react-router-dom";
import { useLogStore } from "@/hooks/use-log-store";
import { ExportPanel } from "@/components/search";

import { useIncidents } from "@/hooks/use-incidents";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { type AnalysisResult, type Anomaly as UIAnomaly, type TimelineDataPoint } from "@/lib/analysis-types";
import { processAnomaliesIntoIncidents, type Anomaly as DBAnomaly, type GeneratedIncident, getIncidentTypeLabel } from "@/lib/incident-decision-layer";
import {
  StatsCard,
  ThreatScore,
  TimelineChart,
  AnomalyList,
  AnomalyDetail,
  TopThreats,
} from "@/components/analysis";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SeverityBadge } from "@/components/shared";
import { toast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

export default function Analysis() {
  const { files } = useLogStore();
  const { session } = useAuth();
  const { createIncident, fetchIncidents } = useIncidents();
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressValue, setProgressValue] = useState(0);
  const [selectedAnomaly, setSelectedAnomaly] = useState<UIAnomaly | null>(null);
  const [generatedIncidents, setGeneratedIncidents] = useState<GeneratedIncident[]>([]);

  const hasFiles = files.length > 0;

  const handleRunAnalysis = useCallback(async () => {
    if (!hasFiles || !session) {
      toast({
        title: "Authentication required",
        description: "Please sign in to run analysis",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    setGeneratedIncidents([]);
    setProgressValue(5);

    try {
      const file = files[0];
      const toISOStringOrNull = (value: Date | string | null | undefined) => {
        if (!value) return null;

        const normalizedDate = value instanceof Date ? value : new Date(value);
        return Number.isNaN(normalizedDate.getTime()) ? null : normalizedDate.toISOString();
      };

      // Step 1: Insert log file record into Supabase
      setProgressValue(10);
      const { data: logFileRecord, error: logFileError } = await supabase
        .from("log_files")
        .insert({
          user_id: session.user.id,
          filename: file.name,
          file_size: file.size,
          file_type: file.format || "text/plain",
          entry_count: file.entries.length,
          status: "pending",
          date_range_start: toISOStringOrNull(file.dateRange?.start),
          date_range_end: toISOStringOrNull(file.dateRange?.end),
        })
        .select()
        .single();

      if (logFileError || !logFileRecord) {
        throw new Error(logFileError?.message || "Failed to create log file record");
      }

      // Step 2: Prepare log entries for edge function
      setProgressValue(20);
      const logEntries = file.entries.map((entry) => ({
        lineNumber: entry.lineNumber,
        content: entry.rawContent,
        timestamp: toISOStringOrNull(entry.timestamp) ?? undefined,
        level: entry.level,
        source: entry.source,
      }));

      // Step 3: Call the real edge function
      setProgressValue(30);
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-logs`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            logFileId: logFileRecord.id,
            logEntries,
          }),
        }
      );

      setProgressValue(60);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 429) {
          toast({ title: "Rate limit exceeded", description: "Please wait before trying again", variant: "destructive" });
          return;
        }
        if (response.status === 402) {
          toast({ title: "Credits exhausted", description: "Please add funds to continue", variant: "destructive" });
          return;
        }
        throw new Error(errorData.error || `Analysis failed (${response.status})`);
      }

      const edgeResult = await response.json();
      setProgressValue(70);

      // Step 4: Fetch anomalies from DB for this analysis
      const { data: dbAnomalies, error: anomalyFetchError } = await supabase
        .from("anomalies")
        .select("*")
        .eq("analysis_id", edgeResult.analysisId);

      if (anomalyFetchError) {
        console.error("Failed to fetch anomalies:", anomalyFetchError);
      }

      const normalizeConfidence = (score: number | null) => {
        if (score === null || Number.isNaN(Number(score))) return 50;
        const value = Number(score);
        return value <= 1 ? Math.round(value * 100) : value;
      };

      const anomalies: DBAnomaly[] = ((dbAnomalies || []) as DBAnomaly[]).map((a) => ({
        ...a,
        confidence_score: normalizeConfidence(a.confidence_score),
      }));
      setProgressValue(80);

      // Step 5: Convert DB anomalies to UI format
      const uiAnomalies: UIAnomaly[] = anomalies.map((a) => ({
        id: a.id,
        title: a.title,
        description: a.description || "",
        category: (a.category || "other") as UIAnomaly["category"],
        threatLevel: (a.severity || "low") as UIAnomaly["threatLevel"],
        timestamp: new Date(a.created_at),
        sourceIp: a.source_ip || undefined,
        affectedLines: a.log_line_number ? [a.log_line_number] : [],
        confidence: a.confidence_score ?? 50,
        isFalsePositive: false,
        tags: [a.category],
        relatedLogEntries: a.log_content ? [a.log_content] : [],
      }));

      // Build timeline data
      const now = new Date();
      const timelineData: TimelineDataPoint[] = [];
      for (let i = 23; i >= 0; i--) {
        const hour = new Date(now.getTime() - i * 3600000);
        timelineData.push({
          timestamp: hour,
          hour: hour.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
          totalEvents: Math.floor(file.entries.length / 24),
          anomalies: uiAnomalies.filter((a) => {
            const diff = Math.abs(a.timestamp.getTime() - hour.getTime());
            return diff < 3600000;
          }).length,
          errors: 0,
          warnings: 0,
        });
      }

      // Build top IPs
      const ipCounts = new Map<string, { count: number; threatLevel: UIAnomaly["threatLevel"] }>();
      uiAnomalies.forEach((a) => {
        if (a.sourceIp) {
          const existing = ipCounts.get(a.sourceIp);
          ipCounts.set(a.sourceIp, {
            count: (existing?.count || 0) + 1,
            threatLevel: a.threatLevel,
          });
        }
      });

      const result: AnalysisResult = {
        id: edgeResult.analysisId,
        fileId: logFileRecord.id,
        fileName: file.name,
        analyzedAt: now,
        duration: edgeResult.processingTimeMs || 0,
        totalEntries: file.entries.length,
        anomalies: uiAnomalies,
        stats: {
          criticalCount: uiAnomalies.filter((a) => a.threatLevel === "critical").length,
          highCount: uiAnomalies.filter((a) => a.threatLevel === "high").length,
          mediumCount: uiAnomalies.filter((a) => a.threatLevel === "medium").length,
          lowCount: uiAnomalies.filter((a) => a.threatLevel === "low").length,
          infoCount: uiAnomalies.filter((a) => a.threatLevel === "info").length,
        },
        timelineData,
        topIPs: Array.from(ipCounts.entries())
          .map(([ip, data]) => ({ ip, count: data.count, threatLevel: data.threatLevel }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
        topURLs: [],
      };

      setAnalysisResult(result);
      setProgressValue(85);

      // Step 6: Generate incidents using decision layer
      const incidents = processAnomaliesIntoIncidents(anomalies, edgeResult.threatScore);

      // Step 7: Insert incidents into DB
      let insertedCount = 0;
      for (const incident of incidents) {
        try {
          const created = await createIncident({
            title: incident.title,
            description: incident.description || "",
            severity: incident.severity,
            status: "open",
            related_anomaly_ids: incident.relatedAnomalyIds,
            tags: [...(incident.tags || []), incident.incidentType],
            notes: `Auto-generated from analysis ${edgeResult.analysisId}. Confidence: ${incident.confidenceScore}%. Source IP: ${incident.sourceIp || "N/A"}`,
          });
          if (created) insertedCount++;
        } catch (err) {
          console.error("Failed to create incident:", err);
        }
      }

      setGeneratedIncidents(incidents);
      setProgressValue(100);

      // Refresh incidents list so dashboard picks up new data
      await fetchIncidents();

      toast({
        title: "Analysis Complete",
        description: `Found ${uiAnomalies.length} anomalies, created ${insertedCount} incidents. Threat score: ${edgeResult.threatScore}/100`,
      });
    } catch (error) {
      console.error("Analysis error:", error);
      toast({
        title: "Analysis failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
      setTimeout(() => setProgressValue(0), 1000);
    }
  }, [hasFiles, session, files, createIncident, fetchIncidents]);

  const threatScore = useMemo(() => {
    if (!analysisResult) return 0;
    const { stats } = analysisResult;
    return Math.min(100, stats.criticalCount * 25 + stats.highCount * 15 + stats.mediumCount * 8 + stats.lowCount * 3);
  }, [analysisResult]);

  const handleMarkFalsePositive = (id: string) => {
    if (!analysisResult) return;
    setAnalysisResult({
      ...analysisResult,
      anomalies: analysisResult.anomalies.map((a) =>
        a.id === id ? { ...a, isFalsePositive: true } : a
      ),
    });
    setSelectedAnomaly(null);

    // Also mark in DB
    supabase.from("anomalies").update({ is_false_positive: true }).eq("id", id).then();
  };

  if (!hasFiles) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Analysis</h1>
            <p className="text-muted-foreground">ML-powered security analysis and anomaly detection</p>
          </div>
        </div>
        <div className="flex items-center justify-center min-h-[400px]">
          <EmptyState
            icon={<FileText className="h-12 w-12 text-muted-foreground" />}
            title="No log files uploaded"
            description="Upload log files first to run security analysis"
            action={
              <Button asChild>
                <Link to="/upload"><FileText className="h-4 w-4 mr-2" />Upload Logs</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analysis</h1>
          <p className="text-muted-foreground">
            {analysisResult
              ? `Analyzed ${analysisResult.fileName} • ${analysisResult.anomalies.length} anomalies detected`
              : "ML-powered security analysis and anomaly detection"}
          </p>
        </div>
        <Button onClick={handleRunAnalysis} disabled={isAnalyzing}>
          {isAnalyzing ? (
            <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Analyzing...</>
          ) : (
            <><Play className="h-4 w-4 mr-2" />{analysisResult ? "Re-run Analysis" : "Run Analysis"}</>
          )}
        </Button>
      </div>

      {isAnalyzing && progressValue > 0 && (
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {progressValue < 30 ? "Preparing log data..." :
                   progressValue < 60 ? "Running AI analysis..." :
                   progressValue < 80 ? "Processing anomalies..." :
                   progressValue < 95 ? "Creating incidents..." : "Finalizing..."}
                </span>
                <span className="text-foreground font-mono">{progressValue}%</span>
              </div>
              <Progress value={progressValue} className="h-2" />
            </div>
          </CardContent>
        </Card>
      )}

      {!analysisResult && !isAnalyzing ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <EmptyState
            icon={<Play className="h-12 w-12 text-muted-foreground" />}
            title="Ready to analyze"
            description={`${files.length} log file(s) ready for security analysis`}
            action={
              <Button onClick={handleRunAnalysis} disabled={isAnalyzing}>
                <Play className="h-4 w-4 mr-2" />Start Analysis
              </Button>
            }
          />
        </div>
      ) : analysisResult ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <ThreatScore score={threatScore} />
            <StatsCard
              title="Critical"
              value={analysisResult.stats.criticalCount}
              icon={<AlertTriangle className="h-5 w-5 text-destructive" />}
              variant="critical"
              trend={analysisResult.stats.criticalCount > 0 ? { value: 15, isPositive: false } : undefined}
            />
            <StatsCard
              title="High"
              value={analysisResult.stats.highCount}
              icon={<AlertCircle className="h-5 w-5 text-warning" />}
              variant="warning"
            />
            <StatsCard
              title="Medium / Low"
              value={analysisResult.stats.mediumCount + analysisResult.stats.lowCount}
              icon={<Shield className="h-5 w-5 text-info" />}
              variant="info"
            />
          </div>

          <TimelineChart data={analysisResult.timelineData} />

          {generatedIncidents.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                  Generated Incidents ({generatedIncidents.length})
                </CardTitle>
                <Button asChild variant="outline" size="sm">
                  <Link to="/incidents">
                    View All Incidents
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {generatedIncidents.slice(0, 5).map((incident, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                      <SeverityBadge level={incident.severity} />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-foreground truncate">{incident.title}</h4>
                        <p className="text-sm text-muted-foreground line-clamp-1">{incident.description}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {getIncidentTypeLabel(incident.incidentType)}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            {incident.confidenceScore}% confidence
                          </Badge>
                          {incident.sourceIp && (
                            <Badge variant="secondary" className="text-xs font-mono">
                              {incident.sourceIp}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {generatedIncidents.length > 5 && (
                  <p className="text-sm text-muted-foreground mt-3 text-center">
                    +{generatedIncidents.length - 5} more incidents
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <AnomalyList
                anomalies={analysisResult.anomalies}
                selectedId={selectedAnomaly?.id}
                onSelectAnomaly={setSelectedAnomaly}
              />
            </div>
            <div className="space-y-6">
              {selectedAnomaly ? (
                <AnomalyDetail
                  anomaly={selectedAnomaly}
                  onClose={() => setSelectedAnomaly(null)}
                  onMarkFalsePositive={handleMarkFalsePositive}
                />
              ) : (
                <TopThreats topIPs={analysisResult.topIPs} topURLs={analysisResult.topURLs} />
              )}
              <ExportPanel files={files} analysisResult={analysisResult} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
