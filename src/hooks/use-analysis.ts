import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./use-auth";
import { toast } from "@/hooks/use-toast";
import { processAnomaliesIntoIncidents, type Anomaly, type GeneratedIncident } from "@/lib/incident-decision-layer";

interface LogEntry {
  lineNumber: number;
  content: string;
  timestamp?: string;
  level?: string;
  source?: string;
}

interface AnalysisResult {
  analysisId: string;
  threatScore: number;
  summary: string;
  anomalyCount: number;
  processingTimeMs: number;
  generatedIncidents?: GeneratedIncident[];
}

export function useAnalysis() {
  const { session } = useAuth();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);

  // Helper to fetch anomalies for a specific analysis
  const fetchAnomaliesForAnalysis = async (analysisId: string) => {
    const { data, error } = await supabase
      .from("anomalies")
      .select("*")
      .eq("analysis_id", analysisId);

    if (error) {
      console.error("Failed to fetch anomalies for incident processing:", error);
      return [];
    }

    return data || [];
  };

  // Helper to insert generated incidents
  const insertGeneratedIncidents = async (incidents: GeneratedIncident[]) => {
    if (!session?.user) return;

    const incidentsToInsert = incidents.map((incident) => ({
      user_id: session.user.id,
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      status: "open" as const,
      related_anomaly_ids: incident.relatedAnomalyIds,
      tags: [...incident.tags, incident.incidentType],
      notes: `Auto-generated from analysis. Confidence: ${incident.confidenceScore}%. Type: ${incident.incidentType}`,
    }));

    const { error } = await supabase.from("incidents").insert(incidentsToInsert as any);

    if (error) {
      console.error("Failed to insert incidents:", error);
      toast({
        title: "Warning",
        description: "Analysis complete but failed to create some incidents",
        variant: "destructive",
      });
    }
  };

  const analyzeLogFile = async (
    logFileId: string,
    logEntries: LogEntry[]
  ): Promise<AnalysisResult | null> => {
    if (!session) {
      toast({
        title: "Authentication required",
        description: "Please sign in to analyze logs",
        variant: "destructive",
      });
      return null;
    }

    setIsAnalyzing(true);
    setProgress(10);

    try {
      setProgress(30);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-logs`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            logFileId,
            logEntries,
          }),
        }
      );

      setProgress(70);

      if (!response.ok) {
        const errorData = await response.json();
        
        if (response.status === 429) {
          toast({
            title: "Rate limit exceeded",
            description: "Please wait a moment before trying again",
            variant: "destructive",
          });
          return null;
        }
        
        if (response.status === 402) {
          toast({
            title: "Credits exhausted",
            description: "Please add funds to continue using AI analysis",
            variant: "destructive",
          });
          return null;
        }

        throw new Error(errorData.error || "Analysis failed");
      }

      const result: AnalysisResult = await response.json();
      setProgress(80);

      // Fetch anomalies and process them into incidents
      const anomalies = await fetchAnomaliesForAnalysis(result.analysisId);
      const generatedIncidents = processAnomaliesIntoIncidents(
        anomalies as Anomaly[],
        result.threatScore
      );

      // Insert generated incidents into database
      if (generatedIncidents.length > 0) {
        await insertGeneratedIncidents(generatedIncidents);
      }

      setProgress(100);

      toast({
        title: "Analysis complete",
        description: `Found ${result.anomalyCount} anomalies, created ${generatedIncidents.length} incidents`,
      });

      return { ...result, generatedIncidents };
    } catch (error) {
      console.error("Analysis error:", error);
      toast({
        title: "Analysis failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsAnalyzing(false);
      setProgress(0);
    }
  };

  const fetchAnalysisResults = async (logFileId?: string) => {
    let query = supabase
      .from("analysis_results")
      .select("*")
      .order("created_at", { ascending: false });

    if (logFileId) {
      query = query.eq("log_file_id", logFileId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Failed to fetch analysis results:", error);
      return [];
    }

    return data || [];
  };

  const fetchAnomalies = async (analysisId?: string) => {
    let query = supabase
      .from("anomalies")
      .select("*")
      .order("created_at", { ascending: false });

    if (analysisId) {
      query = query.eq("analysis_id", analysisId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Failed to fetch anomalies:", error);
      return [];
    }

    return data || [];
  };

  const markAsFalsePositive = async (anomalyId: string) => {
    const { error } = await supabase
      .from("anomalies")
      .update({ is_false_positive: true })
      .eq("id", anomalyId);

    if (error) {
      toast({
        title: "Failed to update",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }

    toast({
      title: "Marked as false positive",
      description: "This anomaly has been flagged",
    });
    return true;
  };

  return {
    isAnalyzing,
    progress,
    analyzeLogFile,
    fetchAnalysisResults,
    fetchAnomalies,
    markAsFalsePositive,
  };
}
