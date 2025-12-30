import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ParsedLogFile, parseLogContent } from '@/lib/log-parser';

interface UploadProgress {
  fileId: string;
  fileName: string;
  progress: number;
  status: 'pending' | 'parsing' | 'complete' | 'error';
  error?: string;
}

interface LogStore {
  files: ParsedLogFile[];
  selectedFileId: string | null;
  uploadProgress: UploadProgress[];
  
  // Actions
  addFile: (file: ParsedLogFile) => void;
  removeFile: (id: string) => void;
  clearAllFiles: () => void;
  selectFile: (id: string | null) => void;
  getSelectedFile: () => ParsedLogFile | null;
  
  // Upload progress
  setUploadProgress: (progress: UploadProgress) => void;
  removeUploadProgress: (fileId: string) => void;
  clearUploadProgress: () => void;
  
  // Parse and add file
  parseAndAddFile: (file: File) => Promise<void>;
}

export const useLogStore = create<LogStore>()(
  persist(
    (set, get) => ({
      files: [],
      selectedFileId: null,
      uploadProgress: [],

      addFile: (file) => set((state) => ({ 
        files: [...state.files, file] 
      })),

      removeFile: (id) => set((state) => ({
        files: state.files.filter((f) => f.id !== id),
        selectedFileId: state.selectedFileId === id ? null : state.selectedFileId,
      })),

      clearAllFiles: () => set({ 
        files: [], 
        selectedFileId: null 
      }),

      selectFile: (id) => set({ selectedFileId: id }),

      getSelectedFile: () => {
        const state = get();
        return state.files.find((f) => f.id === state.selectedFileId) || null;
      },

      setUploadProgress: (progress) => set((state) => ({
        uploadProgress: [
          ...state.uploadProgress.filter((p) => p.fileId !== progress.fileId),
          progress,
        ],
      })),

      removeUploadProgress: (fileId) => set((state) => ({
        uploadProgress: state.uploadProgress.filter((p) => p.fileId !== fileId),
      })),

      clearUploadProgress: () => set({ uploadProgress: [] }),

      parseAndAddFile: async (file: File) => {
        const fileId = Math.random().toString(36).substring(2, 15);
        
        // Set initial progress
        set((state) => ({
          uploadProgress: [
            ...state.uploadProgress,
            {
              fileId,
              fileName: file.name,
              progress: 0,
              status: 'pending' as const,
            },
          ],
        }));

        try {
          // Update to parsing status
          get().setUploadProgress({
            fileId,
            fileName: file.name,
            progress: 30,
            status: 'parsing',
          });

          // Read file content
          const content = await file.text();

          // Update progress
          get().setUploadProgress({
            fileId,
            fileName: file.name,
            progress: 60,
            status: 'parsing',
          });

          // Parse the log content
          const parsedFile = parseLogContent(content, file.name, file.size);

          // Update progress
          get().setUploadProgress({
            fileId,
            fileName: file.name,
            progress: 100,
            status: 'complete',
          });

          // Add to files
          get().addFile(parsedFile);

          // Remove progress after delay
          setTimeout(() => {
            get().removeUploadProgress(fileId);
          }, 2000);

        } catch (error) {
          get().setUploadProgress({
            fileId,
            fileName: file.name,
            progress: 0,
            status: 'error',
            error: error instanceof Error ? error.message : 'Failed to parse file',
          });
        }
      },
    }),
    {
      name: 'forensics-log-store',
      partialize: (state) => ({ 
        files: state.files,
        selectedFileId: state.selectedFileId,
      }),
    }
  )
);
