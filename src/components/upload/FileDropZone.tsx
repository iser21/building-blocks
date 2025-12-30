import { useState, useCallback } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface FileDropZoneProps {
  onFilesSelected: (files: File[]) => void;
  acceptedFormats?: string[];
  maxFileSize?: number; // in bytes
  multiple?: boolean;
}

const DEFAULT_FORMATS = ['.log', '.txt', '.json', '.csv'];
const DEFAULT_MAX_SIZE = 50 * 1024 * 1024; // 50MB

export function FileDropZone({
  onFilesSelected,
  acceptedFormats = DEFAULT_FORMATS,
  maxFileSize = DEFAULT_MAX_SIZE,
  multiple = true,
}: FileDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const { toast } = useToast();

  const validateFiles = useCallback(
    (files: File[]): { valid: File[]; errors: string[] } => {
      const valid: File[] = [];
      const errors: string[] = [];

      files.forEach((file) => {
        // Check file extension
        const ext = '.' + file.name.split('.').pop()?.toLowerCase();
        if (!acceptedFormats.includes(ext)) {
          errors.push(`${file.name}: Unsupported format (${ext})`);
          return;
        }

        // Check file size
        if (file.size > maxFileSize) {
          const maxMB = Math.round(maxFileSize / (1024 * 1024));
          errors.push(`${file.name}: File too large (max ${maxMB}MB)`);
          return;
        }

        valid.push(file);
      });

      return { valid, errors };
    },
    [acceptedFormats, maxFileSize]
  );

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      const { valid, errors: validationErrors } = validateFiles(fileArray);

      if (validationErrors.length > 0) {
        setErrors(validationErrors);
        validationErrors.forEach((error) => {
          toast({
            title: 'Validation Error',
            description: error,
            variant: 'destructive',
          });
        });
      }

      if (valid.length > 0) {
        onFilesSelected(multiple ? valid : [valid[0]]);
        setErrors([]);
      }
    },
    [validateFiles, onFilesSelected, multiple, toast]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        handleFiles(e.target.files);
      }
      // Reset input
      e.target.value = '';
    },
    [handleFiles]
  );

  return (
    <div className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative border-2 border-dashed rounded-lg p-12 text-center transition-all cursor-pointer',
          'hover:border-primary/50 hover:bg-primary/5',
          isDragging
            ? 'border-primary bg-primary/10 scale-[1.02]'
            : 'border-border'
        )}
      >
        <input
          type="file"
          id="file-upload"
          className="hidden"
          multiple={multiple}
          accept={acceptedFormats.join(',')}
          onChange={handleFileInput}
        />
        <label htmlFor="file-upload" className="cursor-pointer block">
          <div className="flex flex-col items-center gap-4">
            <div
              className={cn(
                'h-16 w-16 rounded-full flex items-center justify-center transition-all',
                isDragging
                  ? 'bg-primary/20 scale-110'
                  : 'bg-primary/10'
              )}
            >
              <Upload
                className={cn(
                  'h-8 w-8 transition-colors',
                  isDragging ? 'text-primary' : 'text-primary/70'
                )}
              />
            </div>
            <div>
              <p className="text-lg font-medium text-foreground">
                {isDragging ? 'Drop files here' : 'Drag and drop log files'}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                or click to browse your computer
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {acceptedFormats.map((format) => (
                <span
                  key={format}
                  className="font-mono text-xs px-2 py-1 rounded bg-secondary text-muted-foreground"
                >
                  {format}
                </span>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Max file size: {Math.round(maxFileSize / (1024 * 1024))}MB
            </p>
          </div>
        </label>
      </div>

      {/* Validation Errors */}
      {errors.length > 0 && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-1">
              {errors.map((error, index) => (
                <p key={index} className="text-sm text-destructive">
                  {error}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
