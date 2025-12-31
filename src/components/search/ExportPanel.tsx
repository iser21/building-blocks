import { useState } from "react";
import { format } from "date-fns";
import {
  Download,
  FileText,
  FileSpreadsheet,
  Loader2,
  Check,
  Calendar,
  AlertTriangle,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import type { ParsedLogFile } from "@/lib/log-parser";
import type { AnalysisResult } from "@/lib/analysis-types";

interface ExportPanelProps {
  files: ParsedLogFile[];
  analysisResult?: AnalysisResult | null;
}

type ExportFormat = "csv" | "json" | "txt";
type ReportType = "summary" | "detailed" | "executive";

interface ExportOptions {
  format: ExportFormat;
  includeTimestamps: boolean;
  includeRawContent: boolean;
  includeMetadata: boolean;
  filterByLevel: string[];
}

export function ExportPanel({ files, analysisResult }: ExportPanelProps) {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: "csv",
    includeTimestamps: true,
    includeRawContent: true,
    includeMetadata: false,
    filterByLevel: [],
  });
  const [reportType, setReportType] = useState<ReportType>("summary");
  const [reportTitle, setReportTitle] = useState("Security Incident Report");
  const [reportNotes, setReportNotes] = useState("");

  const toggleFileSelection = (fileId: string) => {
    setSelectedFiles((prev) =>
      prev.includes(fileId) ? prev.filter((id) => id !== fileId) : [...prev, fileId]
    );
  };

  const selectAllFiles = () => {
    if (selectedFiles.length === files.length) {
      setSelectedFiles([]);
    } else {
      setSelectedFiles(files.map((f) => f.id));
    }
  };

  const exportToCSV = (entries: { file: string; line: number; timestamp: string; level: string; message: string; raw: string }[]) => {
    const headers = ["File", "Line", "Timestamp", "Level", "Message"];
    if (exportOptions.includeRawContent) headers.push("Raw Content");
    
    const rows = entries.map((e) => {
      const row = [e.file, e.line.toString(), e.timestamp, e.level, `"${e.message.replace(/"/g, '""')}"`];
      if (exportOptions.includeRawContent) row.push(`"${e.raw.replace(/"/g, '""')}"`);
      return row.join(",");
    });
    
    return [headers.join(","), ...rows].join("\n");
  };

  const exportToJSON = (entries: unknown[]) => {
    return JSON.stringify(entries, null, 2);
  };

  const exportToTXT = (entries: { file: string; line: number; timestamp: string; level: string; raw: string }[]) => {
    return entries.map((e) => `[${e.timestamp}] [${e.level.toUpperCase()}] ${e.raw}`).join("\n");
  };

  const handleExport = async () => {
    if (selectedFiles.length === 0) {
      toast({ title: "No files selected", description: "Please select at least one file to export.", variant: "destructive" });
      return;
    }

    setIsExporting(true);
    try {
      const selectedFileData = files.filter((f) => selectedFiles.includes(f.id));
      const allEntries = selectedFileData.flatMap((file) =>
        file.entries
          .filter((e) => exportOptions.filterByLevel.length === 0 || exportOptions.filterByLevel.includes(e.level))
          .map((e) => ({
            file: file.name,
            line: e.lineNumber,
            timestamp: e.timestamp ? format(e.timestamp, "yyyy-MM-dd HH:mm:ss") : "",
            level: e.level,
            message: e.message,
            raw: e.rawContent,
            ...(exportOptions.includeMetadata ? { metadata: e.metadata } : {}),
          }))
      );

      let content: string;
      let mimeType: string;
      let extension: string;

      switch (exportOptions.format) {
        case "csv":
          content = exportToCSV(allEntries);
          mimeType = "text/csv";
          extension = "csv";
          break;
        case "json":
          content = exportToJSON(allEntries);
          mimeType = "application/json";
          extension = "json";
          break;
        case "txt":
          content = exportToTXT(allEntries);
          mimeType = "text/plain";
          extension = "txt";
          break;
      }

      // Create and download file
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `log-export-${format(new Date(), "yyyy-MM-dd-HHmmss")}.${extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: "Export successful", description: `Exported ${allEntries.length} log entries.` });
      setExportDialogOpen(false);
    } catch (error) {
      toast({ title: "Export failed", description: "An error occurred while exporting.", variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  const generateReport = async () => {
    if (!analysisResult) {
      toast({ title: "No analysis available", description: "Run an analysis first to generate a report.", variant: "destructive" });
      return;
    }

    setIsExporting(true);
    try {
      const reportDate = format(new Date(), "MMMM d, yyyy 'at' HH:mm");
      const { stats, anomalies, topIPs, topURLs } = analysisResult;

      let reportContent = `# ${reportTitle}\n\n`;
      reportContent += `**Generated:** ${reportDate}\n`;
      reportContent += `**Report Type:** ${reportType.charAt(0).toUpperCase() + reportType.slice(1)}\n\n`;

      if (reportNotes) {
        reportContent += `## Notes\n${reportNotes}\n\n`;
      }

      reportContent += `## Executive Summary\n`;
      reportContent += `- **Total Anomalies Detected:** ${anomalies.length}\n`;
      reportContent += `- **Critical Issues:** ${stats.criticalCount}\n`;
      reportContent += `- **High Severity:** ${stats.highCount}\n`;
      reportContent += `- **Medium Severity:** ${stats.mediumCount}\n`;
      reportContent += `- **Low Severity:** ${stats.lowCount}\n\n`;

      if (reportType !== "executive") {
        reportContent += `## Top Suspicious IPs\n`;
        topIPs.slice(0, 5).forEach((ip) => {
          reportContent += `- **${ip.ip}**: ${ip.count} occurrences (${ip.threatLevel})\n`;
        });
        reportContent += `\n`;

        reportContent += `## Top Targeted URLs\n`;
        topURLs.slice(0, 5).forEach((url) => {
          reportContent += `- **${url.url}**: ${url.count} hits (${url.threatLevel})\n`;
        });
        reportContent += `\n`;
      }

      if (reportType === "detailed") {
        reportContent += `## Detailed Anomaly List\n\n`;
        anomalies.forEach((a, idx) => {
          reportContent += `### ${idx + 1}. ${a.title}\n`;
          reportContent += `- **Severity:** ${a.threatLevel.toUpperCase()}\n`;
          reportContent += `- **Category:** ${a.category}\n`;
          reportContent += `- **Confidence:** ${a.confidence}%\n`;
          reportContent += `- **Description:** ${a.description}\n`;
          if (a.sourceIp) reportContent += `- **Source IP:** ${a.sourceIp}\n`;
          if (a.targetUrl) reportContent += `- **Target URL:** ${a.targetUrl}\n`;
          reportContent += `\n`;
        });
      }

      reportContent += `---\n*Report generated by Log Forensics Tool*\n`;

      // Download report
      const blob = new Blob([reportContent], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `security-report-${format(new Date(), "yyyy-MM-dd")}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: "Report generated", description: "Security report has been downloaded." });
      setReportDialogOpen(false);
    } catch (error) {
      toast({ title: "Report generation failed", variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Download className="h-4 w-4" />
          Export & Reports
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Export Logs */}
        <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full justify-start">
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Export Log Data
              <Badge variant="secondary" className="ml-auto">
                {files.length} file(s)
              </Badge>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Export Log Data</DialogTitle>
              <DialogDescription>
                Select files and format for export
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* File Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Select Files</Label>
                  <Button variant="ghost" size="sm" onClick={selectAllFiles}>
                    {selectedFiles.length === files.length ? "Deselect All" : "Select All"}
                  </Button>
                </div>
                <div className="max-h-40 space-y-2 overflow-auto rounded-lg border p-2">
                  {files.map((file) => (
                    <div key={file.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`file-${file.id}`}
                        checked={selectedFiles.includes(file.id)}
                        onCheckedChange={() => toggleFileSelection(file.id)}
                      />
                      <Label htmlFor={`file-${file.id}`} className="cursor-pointer text-sm">
                        {file.name}
                      </Label>
                    </div>
                  ))}
                  {files.length === 0 && (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No log files available
                    </p>
                  )}
                </div>
              </div>

              {/* Format Selection */}
              <div className="space-y-2">
                <Label>Export Format</Label>
                <Select
                  value={exportOptions.format}
                  onValueChange={(v) => setExportOptions({ ...exportOptions, format: v as ExportFormat })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="csv">CSV (Spreadsheet)</SelectItem>
                    <SelectItem value="json">JSON</SelectItem>
                    <SelectItem value="txt">Plain Text</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Options */}
              <div className="space-y-2">
                <Label>Options</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="include-timestamps"
                      checked={exportOptions.includeTimestamps}
                      onCheckedChange={(c) => setExportOptions({ ...exportOptions, includeTimestamps: !!c })}
                    />
                    <Label htmlFor="include-timestamps" className="text-sm">Include timestamps</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="include-raw"
                      checked={exportOptions.includeRawContent}
                      onCheckedChange={(c) => setExportOptions({ ...exportOptions, includeRawContent: !!c })}
                    />
                    <Label htmlFor="include-raw" className="text-sm">Include raw content</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="include-metadata"
                      checked={exportOptions.includeMetadata}
                      onCheckedChange={(c) => setExportOptions({ ...exportOptions, includeMetadata: !!c })}
                    />
                    <Label htmlFor="include-metadata" className="text-sm">Include metadata</Label>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setExportDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleExport} disabled={isExporting || selectedFiles.length === 0}>
                {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Export
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Generate Report */}
        <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full justify-start" disabled={!analysisResult}>
              <FileText className="mr-2 h-4 w-4" />
              Generate Report
              {analysisResult && (
                <Badge variant="secondary" className="ml-auto">
                  {analysisResult.anomalies.length} findings
                </Badge>
              )}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Generate Security Report</DialogTitle>
              <DialogDescription>
                Create a formatted report of your analysis findings
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Report Title</Label>
                <Input value={reportTitle} onChange={(e) => setReportTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Report Type</Label>
                <Select value={reportType} onValueChange={(v) => setReportType(v as ReportType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="executive">Executive Summary</SelectItem>
                    <SelectItem value="summary">Summary Report</SelectItem>
                    <SelectItem value="detailed">Detailed Technical Report</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Additional Notes (optional)</Label>
                <Textarea
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Add any additional context or notes..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={generateReport} disabled={isExporting}>
                {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
                Generate
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
