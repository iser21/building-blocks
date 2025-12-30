import { FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface UploadProgressItem {
  fileId: string;
  fileName: string;
  progress: number;
  status: 'pending' | 'parsing' | 'complete' | 'error';
  error?: string;
}

interface UploadProgressProps {
  items: UploadProgressItem[];
}

export function UploadProgress({ items }: UploadProgressProps) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.fileId}
          className={cn(
            'p-4 rounded-lg border transition-all',
            item.status === 'complete' && 'bg-primary/5 border-primary/20',
            item.status === 'error' && 'bg-destructive/5 border-destructive/20',
            (item.status === 'pending' || item.status === 'parsing') &&
              'bg-secondary border-border'
          )}
        >
          <div className="flex items-center gap-3">
            {/* Status Icon */}
            <div
              className={cn(
                'h-10 w-10 rounded-lg flex items-center justify-center shrink-0',
                item.status === 'complete' && 'bg-primary/10',
                item.status === 'error' && 'bg-destructive/10',
                (item.status === 'pending' || item.status === 'parsing') &&
                  'bg-muted'
              )}
            >
              {item.status === 'complete' && (
                <CheckCircle className="h-5 w-5 text-primary" />
              )}
              {item.status === 'error' && (
                <AlertCircle className="h-5 w-5 text-destructive" />
              )}
              {(item.status === 'pending' || item.status === 'parsing') && (
                <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
              )}
            </div>

            {/* File Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-sm text-foreground truncate">
                  {item.fileName}
                </p>
                <span
                  className={cn(
                    'text-xs font-medium shrink-0',
                    item.status === 'complete' && 'text-primary',
                    item.status === 'error' && 'text-destructive',
                    (item.status === 'pending' || item.status === 'parsing') &&
                      'text-muted-foreground'
                  )}
                >
                  {item.status === 'pending' && 'Queued'}
                  {item.status === 'parsing' && 'Parsing...'}
                  {item.status === 'complete' && 'Complete'}
                  {item.status === 'error' && 'Failed'}
                </span>
              </div>

              {/* Progress Bar */}
              {(item.status === 'pending' || item.status === 'parsing') && (
                <Progress value={item.progress} className="h-1.5 mt-2" />
              )}

              {/* Error Message */}
              {item.status === 'error' && item.error && (
                <p className="text-xs text-destructive mt-1">{item.error}</p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
