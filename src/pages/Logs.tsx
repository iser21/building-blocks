import { useState } from "react";
import { FileText, Upload, Search, Filter, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared";
import { Link, useNavigate } from "react-router-dom";
import { useLogStore } from "@/hooks/use-log-store";
import { FileListItem, FileInfoPanel, LogViewer } from "@/components/logs";
import { useToast } from "@/hooks/use-toast";

export default function Logs() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { files, selectedFileId, selectFile, removeFile, getSelectedFile } = useLogStore();
  const [searchQuery, setSearchQuery] = useState("");

  const selectedFile = getSelectedFile();

  const filteredFiles = files.filter((file) =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = (id: string) => {
    removeFile(id);
    toast({
      title: "File deleted",
      description: "The log file has been removed.",
    });
  };

  const handleView = (id: string) => {
    selectFile(id);
  };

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

      {files.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="py-12">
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
      ) : (
        <div className="grid lg:grid-cols-[1fr,320px] gap-6">
          {/* Main Content */}
          <div className="space-y-4">
            {/* Search Bar */}
            <Card className="bg-card border-border">
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search log files..."
                      className="pl-10 bg-secondary border-border font-mono"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Selected File Viewer */}
            {selectedFile ? (
              <Card className="bg-card border-border overflow-hidden">
                <CardHeader className="pb-0">
                  <CardTitle className="flex items-center justify-between">
                    <span className="font-mono text-sm truncate">{selectedFile.name}</span>
                    <Button variant="ghost" size="sm" onClick={() => selectFile(null)}>
                      Close
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 h-[500px]">
                  <LogViewer entries={selectedFile.entries} />
                </CardContent>
              </Card>
            ) : (
              /* File List */
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle>All Log Files ({filteredFiles.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {filteredFiles.map((file) => (
                    <FileListItem
                      key={file.id}
                      file={file}
                      isSelected={selectedFileId === file.id}
                      onSelect={() => selectFile(file.id)}
                      onView={() => handleView(file.id)}
                      onDelete={() => handleDelete(file.id)}
                    />
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar - File Info */}
          {selectedFile && (
            <FileInfoPanel
              file={selectedFile}
              onDelete={() => handleDelete(selectedFile.id)}
              onView={() => {}}
            />
          )}
        </div>
      )}
    </div>
  );
}
