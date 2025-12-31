import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  filters: SearchFilters;
  createdAt: Date;
}

export interface SearchFilters {
  logLevels: string[];
  dateRange: { start: Date | null; end: Date | null };
  sources: string[];
  ipAddresses: string[];
  useRegex: boolean;
}

export interface SearchResult {
  fileId: string;
  fileName: string;
  entryId: string;
  lineNumber: number;
  content: string;
  timestamp: Date | null;
  level: string;
  matchedText: string;
  context: { before: string; after: string };
}

interface SearchStore {
  query: string;
  filters: SearchFilters;
  results: SearchResult[];
  isSearching: boolean;
  recentSearches: string[];
  savedSearches: SavedSearch[];

  setQuery: (query: string) => void;
  setFilters: (filters: Partial<SearchFilters>) => void;
  resetFilters: () => void;
  setResults: (results: SearchResult[]) => void;
  setIsSearching: (isSearching: boolean) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  saveSearch: (name: string) => void;
  deleteSavedSearch: (id: string) => void;
  loadSavedSearch: (id: string) => void;
}

const defaultFilters: SearchFilters = {
  logLevels: [],
  dateRange: { start: null, end: null },
  sources: [],
  ipAddresses: [],
  useRegex: false,
};

export const useSearchStore = create<SearchStore>()(
  persist(
    (set, get) => ({
      query: "",
      filters: defaultFilters,
      results: [],
      isSearching: false,
      recentSearches: [],
      savedSearches: [],

      setQuery: (query) => set({ query }),

      setFilters: (filters) =>
        set((state) => ({
          filters: { ...state.filters, ...filters },
        })),

      resetFilters: () => set({ filters: defaultFilters }),

      setResults: (results) => set({ results }),

      setIsSearching: (isSearching) => set({ isSearching }),

      addRecentSearch: (query) =>
        set((state) => {
          const filtered = state.recentSearches.filter((q) => q !== query);
          return {
            recentSearches: [query, ...filtered].slice(0, 10),
          };
        }),

      clearRecentSearches: () => set({ recentSearches: [] }),

      saveSearch: (name) => {
        const state = get();
        const newSearch: SavedSearch = {
          id: Math.random().toString(36).substring(2, 15),
          name,
          query: state.query,
          filters: state.filters,
          createdAt: new Date(),
        };
        set((state) => ({
          savedSearches: [...state.savedSearches, newSearch],
        }));
      },

      deleteSavedSearch: (id) =>
        set((state) => ({
          savedSearches: state.savedSearches.filter((s) => s.id !== id),
        })),

      loadSavedSearch: (id) => {
        const search = get().savedSearches.find((s) => s.id === id);
        if (search) {
          set({
            query: search.query,
            filters: search.filters,
          });
        }
      },
    }),
    {
      name: "forensics-search-store",
      partialize: (state) => ({
        recentSearches: state.recentSearches,
        savedSearches: state.savedSearches,
      }),
    }
  )
);
