import { AlertTriangle, Clock, MapPin, ExternalLink, Tag, ChevronRight, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Anomaly, getThreatLevelColor, getThreatLevelBg, getCategoryLabel, getCategoryIcon } from '@/lib/analysis-types';
import { formatTimestamp } from '@/lib/log-parser';

interface AnomalyListProps {
  anomalies: Anomaly[];
  onSelectAnomaly?: (anomaly: Anomaly) => void;
  selectedId?: string;
  className?: string;
}

export function AnomalyList({ anomalies, onSelectAnomaly, selectedId, className }: AnomalyListProps) {
  return (
    <Card className={cn('bg-card border-border', className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" />
            Detected Anomalies
          </span>
          <Badge variant="outline" className="font-mono">{anomalies.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border">
          {anomalies.map((anomaly) => (
            <button
              key={anomaly.id}
              onClick={() => onSelectAnomaly?.(anomaly)}
              className={cn(
                'w-full p-4 text-left transition-colors hover:bg-muted/50',
                selectedId === anomaly.id && 'bg-muted/30'
              )}
            >
              <div className="flex items-start gap-3">
                {/* Category Icon */}
                <div className={cn('p-2 rounded-lg text-lg shrink-0', getThreatLevelBg(anomaly.threatLevel))}>
                  {getCategoryIcon(anomaly.category)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-medium text-foreground truncate">{anomaly.title}</h4>
                    <Badge variant="outline" className={cn('shrink-0 text-[10px] uppercase', getThreatLevelColor(anomaly.threatLevel))}>
                      {anomaly.threatLevel}
                    </Badge>
                  </div>
                  
                  <p className="text-xs text-muted-foreground line-clamp-2">{anomaly.description}</p>
                  
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTimestamp(anomaly.timestamp)}
                    </span>
                    {anomaly.sourceIp && (
                      <span className="flex items-center gap-1 font-mono">
                        <MapPin className="h-3 w-3" />
                        {anomaly.sourceIp}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Tag className="h-3 w-3" />
                      {getCategoryLabel(anomaly.category)}
                    </span>
                  </div>

                  {/* Confidence */}
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn('h-full rounded-full', anomaly.confidence >= 80 ? 'bg-primary' : anomaly.confidence >= 50 ? 'bg-warning' : 'bg-muted-foreground')}
                        style={{ width: `${anomaly.confidence}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">{anomaly.confidence}%</span>
                  </div>
                </div>

                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </div>
            </button>
          ))}

          {anomalies.length === 0 && (
            <div className="p-8 text-center">
              <CheckCircle className="h-8 w-8 text-primary mx-auto mb-2" />
              <p className="font-medium text-foreground">No anomalies detected</p>
              <p className="text-xs text-muted-foreground">Your logs appear clean</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
