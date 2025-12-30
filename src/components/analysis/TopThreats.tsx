import { Globe, Link2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { getThreatLevelColor } from '@/lib/analysis-types';

interface TopItem {
  ip?: string;
  url?: string;
  count: number;
  threatLevel: 'critical' | 'high' | 'medium' | 'low' | 'info';
}

interface TopThreatsProps {
  topIPs: TopItem[];
  topURLs: TopItem[];
  className?: string;
}

export function TopThreats({ topIPs, topURLs, className }: TopThreatsProps) {
  return (
    <div className={cn('grid md:grid-cols-2 gap-4', className)}>
      {/* Top IPs */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="h-4 w-4 text-primary" />
            Top Suspicious IPs
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {topIPs.map((item, index) => (
              <div key={item.ip} className="flex items-center justify-between p-3 hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-4">{index + 1}.</span>
                  <span className="font-mono text-sm">{item.ip}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn('text-xs font-medium uppercase', getThreatLevelColor(item.threatLevel))}>
                    {item.threatLevel}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{item.count} hits</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top URLs */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Link2 className="h-4 w-4 text-primary" />
            Top Targeted URLs
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {topURLs.map((item, index) => (
              <div key={item.url} className="flex items-center justify-between p-3 hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="text-xs text-muted-foreground w-4 shrink-0">{index + 1}.</span>
                  <span className="font-mono text-sm truncate">{item.url}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={cn('text-xs font-medium uppercase', getThreatLevelColor(item.threatLevel))}>
                    {item.threatLevel}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{item.count}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
