import { FileText, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { FileDropZone, UploadProgress } from "@/components/upload";
import { useLogStore } from "@/hooks/use-log-store";
import { useToast } from "@/hooks/use-toast";

export default function Upload() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { files, uploadProgress, parseAndAddFile } = useLogStore();

  const handleFilesSelected = async (selectedFiles: File[]) => {
    for (const file of selectedFiles) {
      await parseAndAddFile(file);
    }
    
    toast({
      title: "Files processed",
      description: `${selectedFiles.length} file(s) have been parsed and added.`,
    });
  };

  const handleViewLogs = () => {
    navigate("/logs");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Upload Logs</h1>
        <p className="text-muted-foreground">
          Import log files for security analysis
        </p>
      </div>

      {/* Upload Area */}
      <Card className="bg-card border-border">
        <CardContent className="p-6">
          <FileDropZone onFilesSelected={handleFilesSelected} />
        </CardContent>
      </Card>

      {/* Upload Progress */}
      {uploadProgress.length > 0 && (
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Processing Files
            </CardTitle>
          </CardHeader>
          <CardContent>
            <UploadProgress items={uploadProgress} />
          </CardContent>
        </Card>
      )}

      {/* Quick Access to Logs */}
      {files.length > 0 && (
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">
                  {files.length} log file(s) ready for analysis
                </p>
                <p className="text-sm text-muted-foreground">
                  View and analyze your uploaded logs
                </p>
              </div>
              <Button onClick={handleViewLogs}>
                <CheckCircle className="h-4 w-4 mr-2" />
                View Logs
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Supported Formats */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Supported Log Formats</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { format: "Apache/Nginx", ext: ".log", desc: "Web server access logs" },
              { format: "Syslog", ext: ".log", desc: "System event logs" },
              { format: "Windows Event", ext: ".txt", desc: "Windows security logs" },
              { format: "JSON Logs", ext: ".json", desc: "Structured JSON logs" },
            ].map((item) => (
              <div
                key={item.format}
                className="p-4 rounded-lg bg-secondary border border-border"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">
                    {item.ext}
                  </span>
                </div>
                <h4 className="font-medium text-foreground">{item.format}</h4>
                <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
