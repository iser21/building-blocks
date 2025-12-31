import { useState, useMemo } from "react";
import { Play, FileText, RefreshCw, AlertTriangle, AlertCircle, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";
import { Link } from "react-router-dom";
import { useLogStore } from "@/hooks/use-log-store";
import { generateMockAnalysis, type AnalysisResult, type Anomaly } from "@/lib/analysis-types";
import {
  StatsCard,
  ThreatScore,
  TimelineChart,
  AnomalyList,
  AnomalyDetail,
  TopThreats,
} from "@/components/analysis";

export default function Analysis() {
  const { files } = useLogStore();
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedAnomaly, setSelectedAnomaly] = useState<Anomaly | null>(null);

  const hasFiles = files.length > 0;

  const handleRunAnalysis = async () => {
    if (!hasFiles) return;
    setIsAnalyzing(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const result = generateMockAnalysis(files[0].id, files[0].name);
    setAnalysisResult(result);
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
