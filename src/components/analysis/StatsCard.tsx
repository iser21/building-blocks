import { Shield, AlertTriangle, AlertCircle, Info, TrendingUp, TrendingDown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: { value: number; isPositive: boolean };
  variant?: 'default' | 'critical' | 'warning' | 'info' | 'success';
  className?: string;
}

export function StatsCard({ title, value, subtitle, icon, trend, variant = 'default', className }: StatsCardProps) {
  const variantStyles = {
    default: 'bg-card border-border',
    critical: 'bg-destructive/5 border-destructive/20',
    warning: 'bg-warning/5 border-warning/20',
    info: 'bg-info/5 border-info/20',
    success: 'bg-primary/5 border-primary/20',
  };

  const valueStyles = {
    default: 'text-foreground',
    critical: 'text-destructive',
    warning: 'text-warning',
    info: 'text-info',
    success: 'text-primary',
  };

  return (
    <Card className={cn('border', variantStyles[variant], className)}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
            <p className={cn('text-2xl font-bold font-mono', valueStyles[variant])}>{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
            {trend && (
              <div className={cn('flex items-center gap-1 text-xs', trend.isPositive ? 'text-primary' : 'text-destructive')}>
                {trend.isPositive ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                <span>{trend.value}% from last period</span>
              </div>
            )}
          </div>
          <div className={cn('p-2 rounded-lg', variant === 'default' ? 'bg-muted' : variantStyles[variant].replace('bg-', 'bg-').replace('/5', '/10'))}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
