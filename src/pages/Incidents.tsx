import { useState } from "react";
import { AlertTriangle, Filter, Search, Clock, CheckCircle, XCircle, Eye, Trash2, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, SeverityBadge, LoadingSpinner } from "@/components/shared";
import { useIncidents, type Incident } from "@/hooks/use-incidents";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatDistanceToNow } from "date-fns";
import { getIncidentTypeLabel, type IncidentType } from "@/lib/incident-decision-layer";

function getStatusIcon(status: Incident["status"]) {
  switch (status) {
    case "open":
      return <Clock className="h-4 w-4 text-warning" />;
    case "investigating":
      return <Eye className="h-4 w-4 text-info" />;
    case "resolved":
      return <CheckCircle className="h-4 w-4 text-success" />;
    case "closed":
      return <XCircle className="h-4 w-4 text-muted-foreground" />;
    default:
      return <Clock className="h-4 w-4" />;
  }
}

function getStatusLabel(status: Incident["status"]) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function Incidents() {
  const { incidents, loading, fetchIncidents, updateIncident, deleteIncident, resolveIncident } = useIncidents();
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  const filteredIncidents = incidents.filter((incident) => {
    const matchesSearch = 
      incident.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesSeverity = severityFilter === "all" || incident.severity === severityFilter;
    const matchesStatus = statusFilter === "all" || incident.status === statusFilter;
    
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  const incidentCounts = {
    critical: incidents.filter(i => i.severity === "critical").length,
    high: incidents.filter(i => i.severity === "high").length,
    medium: incidents.filter(i => i.severity === "medium").length,
    low: incidents.filter(i => i.severity === "low").length,
    open: incidents.filter(i => i.status === "open").length,
  };

  const handleStatusChange = async (incidentId: string, newStatus: Incident["status"]) => {
    if (newStatus === "resolved") {
      await resolveIncident(incidentId);
    } else {
      await updateIncident(incidentId, { status: newStatus });
    }
  };

  const getIncidentTypeFromTags = (tags: string[]): IncidentType | null => {
    const types: IncidentType[] = [
      "authentication", "brute_force", "suspicious_activity", "sql_injection",
      "xss_attempt", "unauthorized_access", "network_anomaly", "data_exfiltration",
      "malware_indicator", "policy_violation"
    ];
    return tags.find(tag => types.includes(tag as IncidentType)) as IncidentType | null;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Incidents</h1>
          <p className="text-muted-foreground">
            {incidentCounts.open > 0 
              ? `${incidentCounts.open} open incident${incidentCounts.open !== 1 ? 's' : ''} requiring attention`
              : 'Security incidents and threat management'}
          </p>
        </div>
        <Button onClick={fetchIncidents} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-destructive/10 border-destructive/30">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-destructive">{incidentCounts.critical}</div>
            <div className="text-sm text-muted-foreground">Critical</div>
          </CardContent>
        </Card>
        <Card className="bg-warning/10 border-warning/30">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-warning">{incidentCounts.high}</div>
            <div className="text-sm text-muted-foreground">High</div>
          </CardContent>
        </Card>
        <Card className="bg-info/10 border-info/30">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-info">{incidentCounts.medium}</div>
            <div className="text-sm text-muted-foreground">Medium</div>
          </CardContent>
        </Card>
        <Card className="bg-muted border-border">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-muted-foreground">{incidentCounts.low}</div>
            <div className="text-sm text-muted-foreground">Low</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search incidents..."
                className="pl-10 bg-secondary border-border font-mono"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="investigating">Investigating</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Incidents List */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>
            {filteredIncidents.length === incidents.length 
              ? `All Incidents (${incidents.length})`
              : `Filtered Incidents (${filteredIncidents.length} of ${incidents.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredIncidents.length === 0 ? (
            <EmptyState
              icon={<AlertTriangle className="h-8 w-8 text-muted-foreground" />}
              title={incidents.length === 0 ? "No incidents detected" : "No matching incidents"}
              description={incidents.length === 0 
                ? "Run analysis on your log files to detect security incidents"
                : "Try adjusting your search or filter criteria"}
            />
          ) : (
            <div className="space-y-3">
              {filteredIncidents.map((incident) => {
                const incidentType = getIncidentTypeFromTags(incident.tags || []);
                return (
                  <div
                    key={incident.id}
                    className="flex items-start gap-4 p-4 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer"
                    onClick={() => setSelectedIncident(incident)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <SeverityBadge level={incident.severity} />
                        {getStatusIcon(incident.status)}
                        <span className="text-xs text-muted-foreground">
                          {getStatusLabel(incident.status)}
                        </span>
                      </div>
                      <h3 className="font-medium text-foreground truncate">{incident.title}</h3>
                      {incident.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                          {incident.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {incidentType && (
                          <Badge variant="outline" className="text-xs">
                            {getIncidentTypeLabel(incidentType)}
                          </Badge>
                        )}
                        {incident.tags?.filter(t => t !== incidentType).slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDistanceToNow(new Date(incident.created_at), { addSuffix: true })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Incident Detail Dialog */}
      <Dialog open={!!selectedIncident} onOpenChange={() => setSelectedIncident(null)}>
        <DialogContent className="max-w-2xl">
          {selectedIncident && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <SeverityBadge level={selectedIncident.severity} />
                  {getStatusIcon(selectedIncident.status)}
                </div>
                <DialogTitle className="text-xl">{selectedIncident.title}</DialogTitle>
                <DialogDescription asChild>
                  <div className="space-y-4">
                    {selectedIncident.description && (
                      <p className="text-foreground">{selectedIncident.description}</p>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Created:</span>
                        <p className="font-mono">
                          {new Date(selectedIncident.created_at).toLocaleString()}
                        </p>
                      </div>
                      {selectedIncident.resolved_at && (
                        <div>
                          <span className="text-muted-foreground">Resolved:</span>
                          <p className="font-mono">
                            {new Date(selectedIncident.resolved_at).toLocaleString()}
                          </p>
                        </div>
                      )}
                    </div>

                    {selectedIncident.notes && (
                      <div>
                        <span className="text-muted-foreground text-sm">Notes:</span>
                        <p className="text-sm bg-secondary p-3 rounded-md font-mono mt-1">
                          {selectedIncident.notes}
                        </p>
                      </div>
                    )}

                    {selectedIncident.tags && selectedIncident.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {selectedIncident.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-4 border-t">
                      <Select
                        value={selectedIncident.status}
                        onValueChange={(value) => handleStatusChange(selectedIncident.id, value as Incident["status"])}
                      >
                        <SelectTrigger className="w-[180px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="investigating">Investigating</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={async () => {
                          await deleteIncident(selectedIncident.id);
                          setSelectedIncident(null);
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </DialogDescription>
              </DialogHeader>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
