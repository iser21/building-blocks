import { AlertTriangle, Clock, MapPin, ExternalLink, Tag, FileText, Flag, X, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Anomaly, getThreatLevelColor, getThreatLevelBg, getCategoryLabel, getCategoryIcon } from '@/lib/analysis-types';
import { formatTimestamp } from '@/lib/log-parser';

interface AnomalyDetailProps {
  anomaly: Anomaly;
  onClose?: () => void;
  onMarkFalsePositive?: (id: string) => void;
  className?: string;
}

export function AnomalyDetail({ anomaly, onClose, onMarkFalsePositive, className }: AnomalyDetailProps) {
  return (
    <Card className={cn('bg-card border-border', className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{getCategoryIcon(anomaly.category)}</span>
            <span className="text-base">{anomaly.title}</span>
          </div>
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Threat Level Badge */}
        <div className={cn('p-3 rounded-lg border', getThreatLevelBg(anomaly.threatLevel))}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase">Threat Level</span>
            <Badge variant="outline" className={cn('uppercase font-semibold', getThreatLevelColor(anomaly.threatLevel))}>
              {anomaly.threatLevel}
            </Badge>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs font-medium text-muted-foreground uppercase">Confidence</span>
            <span className={cn('font-mono font-semibold', anomaly.confidence >= 80 ? 'text-primary' : 'text-warning')}>
              {anomaly.confidence}%
            </span>
          </div>
        </div>

        {/* Description */}
        <div>
          <h4 className="text-xs font-medium text-muted-foreground uppercase mb-2">Description</h4>
          <p className="text-sm text-foreground">{anomaly.description}</p>
        </div>

        <Separator />

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs text-muted-foreground block mb-1">Category</span>
            <span className="font-medium">{getCategoryLabel(anomaly.category)}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block mb-1">Detected At</span>
            <span className="font-mono text-xs">{formatTimestamp(anomaly.timestamp)}</span>
          </div>
          {anomaly.sourceIp && (
            <div>
              <span className="text-xs text-muted-foreground block mb-1">Source IP</span>
              <span className="font-mono">{anomaly.sourceIp}</span>
            </div>
          )}
          <div>
            <span className="text-xs text-muted-foreground block mb-1">Affected Lines</span>
            <span className="font-mono">{anomaly.affectedLines.length} lines</span>
          </div>
        </div>

        {/* Target URL */}
        {anomaly.targetUrl && (
          <>
            <Separator />
            <div>
              <h4 className="text-xs font-medium text-muted-foreground uppercase mb-2">Target URL</h4>
              <code className="text-xs font-mono bg-secondary p-2 rounded block break-all">
                {anomaly.targetUrl}
              </code>
            </div>
          </>
        )}

        {/* Tags */}
        {anomaly.tags.length > 0 && (
          <>
            <Separator />
            <div>
              <h4 className="text-xs font-medium text-muted-foreground uppercase mb-2">Tags</h4>
              <div className="flex flex-wrap gap-1">
                {anomaly.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs font-mono">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </>
        )}

        <Separator />

        {/* Actions */}
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="flex-1">
            <Eye className="h-3.5 w-3.5 mr-1.5" />
            View in Logs
          </Button>
          <Button
            variant="outline"
            size="sm"
            className={cn(anomaly.isFalsePositive && 'text-muted-foreground')}
            onClick={() => onMarkFalsePositive?.(anomaly.id)}
          >
            <Flag className="h-3.5 w-3.5 mr-1.5" />
            {anomaly.isFalsePositive ? 'Marked False +' : 'False Positive'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
