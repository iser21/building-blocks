import { Shield, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ThreatScoreProps {
  score: number; // 0-100, lower is better
  className?: string;
}

export function ThreatScore({ score, className }: ThreatScoreProps) {
  const getScoreLevel = () => {
    if (score >= 80) return { label: 'Critical', color: 'text-destructive', bg: 'bg-destructive', icon: ShieldAlert };
    if (score >= 60) return { label: 'High Risk', color: 'text-destructive', bg: 'bg-destructive', icon: ShieldAlert };
    if (score >= 40) return { label: 'Medium Risk', color: 'text-warning', bg: 'bg-warning', icon: ShieldQuestion };
    if (score >= 20) return { label: 'Low Risk', color: 'text-info', bg: 'bg-info', icon: Shield };
    return { label: 'Secure', color: 'text-primary', bg: 'bg-primary', icon: ShieldCheck };
  };

  const { label, color, bg, icon: Icon } = getScoreLevel();
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <Card className={cn('bg-card border-border', className)}>
      <CardContent className="p-6 flex flex-col items-center">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-4">Security Score</p>
        
        <div className="relative">
          <svg className="w-32 h-32 transform -rotate-90">
            {/* Background circle */}
            <circle cx="64" cy="64" r="45" fill="none" strokeWidth="8" className="stroke-muted" />
            {/* Progress circle */}
            <circle
              cx="64"
              cy="64"
              r="45"
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              className={bg}
              style={{
                strokeDasharray: circumference,
                strokeDashoffset,
                transition: 'stroke-dashoffset 0.5s ease-in-out',
              }}
            />
          </svg>
          
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Icon className={cn('h-6 w-6 mb-1', color)} />
            <span className={cn('text-3xl font-bold font-mono', color)}>{score}</span>
          </div>
        </div>

        <div className="mt-4 text-center">
          <p className={cn('font-semibold', color)}>{label}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {score >= 40 ? 'Immediate attention required' : 'System appears healthy'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
