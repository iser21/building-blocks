import { useState, useMemo } from "react";
import { Play, FileText, RefreshCw, AlertTriangle, AlertCircle, Shield, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";
import { Link } from "react-router-dom";
import { useLogStore } from "@/hooks/use-log-store";
import { useAnalysis } from "@/hooks/use-analysis";
import { useIncidents } from "@/hooks/use-incidents";
import { generateMockAnalysis, type AnalysisResult, type Anomaly } from "@/lib/analysis-types";
import { type GeneratedIncident, getIncidentTypeLabel } from "@/lib/incident-decision-layer";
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

export default function Analysis() {
  const { files } = useLogStore();
  const { analyzeLogFile, isAnalyzing: hookIsAnalyzing, progress } = useAnalysis();
  const { createIncident } = useIncidents();
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedAnomaly, setSelectedAnomaly] = useState<Anomaly | null>(null);
  const [generatedIncidents, setGeneratedIncidents] = useState<GeneratedIncident[]>([]);

  const hasFiles = files.length > 0;

  const handleRunAnalysis = async () => {
    if (!hasFiles) return;
    setIsAnalyzing(true);
    setGeneratedIncidents([]);
    
    // Use mock analysis for now (can switch to real API when connected)
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const result = generateMockAnalysis(files[0].id, files[0].name);
    setAnalysisResult(result);
    
    // Generate incidents from anomalies
    const mockIncidents: GeneratedIncident[] = result.anomalies
      .filter(a => a.threatLevel === 'critical' || a.threatLevel === 'high' || a.confidence > 60)
      .map(a => ({
        title: a.title,
        description: a.description,
        severity: a.threatLevel === 'info' ? 'low' : a.threatLevel as "critical" | "high" | "medium" | "low",
        incidentType: a.category === 'brute_force' ? 'brute_force' : 
                      a.category === 'sql_injection' ? 'sql_injection' : 
                      a.category === 'xss' ? 'xss_attempt' : 'suspicious_activity',
        sourceIp: a.sourceIp || null,
        confidenceScore: a.confidence,
        relatedAnomalyIds: [a.id],
        tags: a.tags,
        timestamp: a.timestamp.toISOString(),
      }));
    
    // Insert incidents into database
    let insertedCount = 0;
    try {
      const isUuid = (v: string) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);

      for (const incident of mockIncidents) {
        // Mock anomalies use ids like "anom-1" (not UUID). Our zod schema requires UUIDs.
        const safeRelated = (incident.relatedAnomalyIds || []).filter(isUuid);

        const created = await createIncident({
          title: incident.title,
          description: incident.description || "",
          severity: incident.severity,
          status: "open",
          related_anomaly_ids: safeRelated,
          tags: [...(incident.tags || []), incident.incidentType],
          notes: `Auto-generated from analysis. Confidence: ${incident.confidenceScore}%. Source IP: ${incident.sourceIp || 'N/A'}`,
        });
        if (created) insertedCount++;
      }

      if (insertedCount > 0) {
        toast({
          title: "Incidents Created",
          description: `${insertedCount} security incidents saved to database`,
        });
      } else if (mockIncidents.length > 0) {
        toast({
          title: "Analysis Complete",
          description: "Incidents were generated but not saved (non-UUID anomaly IDs were skipped).",
        });
      }
    } catch (error) {
      console.error("Error creating incidents:", error);
      toast({
        title: "Error saving incidents",
        description: error instanceof Error ? error.message : "Failed to save incidents",
        variant: "destructive",
      });
    }
    
    setGeneratedIncidents(mockIncidents);
    setIsAnalyzing(false);
  };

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

      {!analysisResult ? (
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
      ) : (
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

          {/* Generated Incidents Section */}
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
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50"
                    >
                      <SeverityBadge level={incident.severity} />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-foreground truncate">{incident.title}</h4>
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {incident.description}
                        </p>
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
            <div>
              {selectedAnomaly ? (
                <AnomalyDetail
                  anomaly={selectedAnomaly}
                  onClose={() => setSelectedAnomaly(null)}
                  onMarkFalsePositive={handleMarkFalsePositive}
                />
              ) : (
                <TopThreats topIPs={analysisResult.topIPs} topURLs={analysisResult.topURLs} />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
