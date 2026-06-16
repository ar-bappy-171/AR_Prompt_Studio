import { create } from 'zustand';
import type { Prompt, CategoryFilter, CreatePromptData, SortOption } from './types';

interface PromptStore {
  prompts: Prompt[];
  selectedPrompt: Prompt | null;
  searchQuery: string;
  categoryFilter: CategoryFilter;
  sortBy: SortOption;
  sidebarOpen: boolean;
  isCreateDialogOpen: boolean;
  isDetailSheetOpen: boolean;
  isGenerateDialogOpen: boolean;
  editingPrompt: Prompt | null;
  isLoading: boolean;

  // Actions
  setPrompts: (prompts: Prompt[]) => void;
  addPrompt: (prompt: Prompt) => void;
  updatePromptInList: (prompt: Prompt) => void;
  removePrompt: (id: string) => void;
  setSelectedPrompt: (prompt: Prompt | null) => void;
  setSearchQuery: (query: string) => void;
  setCategoryFilter: (filter: CategoryFilter) => void;
  setSortBy: (sort: SortOption) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setCreateDialogOpen: (open: boolean) => void;
  setDetailSheetOpen: (open: boolean) => void;
  setGenerateDialogOpen: (open: boolean) => void;
  setEditingPrompt: (prompt: Prompt | null) => void;
  setIsLoading: (loading: boolean) => void;

  // Fetch
  fetchPrompts: () => Promise<void>;
  createPrompt: (data: CreatePromptData) => Promise<Prompt | null>;
  updatePrompt: (id: string, data: Partial<CreatePromptData>) => Promise<Prompt | null>;
  deletePrompt: (id: string) => Promise<boolean>;
  deleteReferenceImage: (promptId: string, imageId: string) => Promise<boolean>;
  deleteReferenceVideo: (promptId: string, videoId: string) => Promise<boolean>;
  generateVideo: (promptId: string) => Promise<boolean>;

  // Import/Export
  exportData: () => Promise<void>;
  importData: (data: { version: number; prompts: unknown[] }) => Promise<boolean>;
}

export const usePromptStore = create<PromptStore>((set, get) => ({
  prompts: [],
  selectedPrompt: null,
  searchQuery: '',
  categoryFilter: 'all',
  sortBy: 'newest',
  sidebarOpen: false,
  isCreateDialogOpen: false,
  isDetailSheetOpen: false,
  isGenerateDialogOpen: false,
  editingPrompt: null,
  isLoading: false,

  setPrompts: (prompts) => set({ prompts }),
  addPrompt: (prompt) => set((state) => ({ prompts: [prompt, ...state.prompts] })),
  updatePromptInList: (prompt) =>
    set((state) => ({
      prompts: state.prompts.map((p) => (p.id === prompt.id ? prompt : p)),
    })),
  removePrompt: (id) =>
    set((state) => ({
      prompts: state.prompts.filter((p) => p.id !== id),
      selectedPrompt: state.selectedPrompt?.id === id ? null : state.selectedPrompt,
    })),
  setSelectedPrompt: (prompt) => set({ selectedPrompt: prompt }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setCategoryFilter: (filter) => set({ categoryFilter: filter }),
  setSortBy: (sort) => {
    set({ sortBy: sort });
    // Re-fetch with new sort
    get().fetchPrompts();
  },
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setCreateDialogOpen: (open) => set({ isCreateDialogOpen: open, editingPrompt: open ? get().editingPrompt : null }),
  setDetailSheetOpen: (open) => set({ isDetailSheetOpen: open }),
  setGenerateDialogOpen: (open) => set({ isGenerateDialogOpen: open }),
  setEditingPrompt: (prompt) => set({ editingPrompt: prompt, isCreateDialogOpen: !!prompt }),
  setIsLoading: (loading) => set({ isLoading: loading }),

  fetchPrompts: async () => {
    set({ isLoading: true });
    try {
      const sortBy = get().sortBy;
      const res = await fetch(`/api/prompts?sort=${sortBy}`);
      if (!res.ok) throw new Error('Failed to fetch prompts');
      const data = await res.json();
      set({ prompts: data, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch prompts:', error);
      set({ isLoading: false });
    }
  },

  createPrompt: async (data) => {
    try {
      const res = await fetch('/api/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create prompt');
      const prompt = await res.json();
      get().addPrompt(prompt);
      return prompt;
    } catch (error) {
      console.error('Failed to create prompt:', error);
      return null;
    }
  },

  updatePrompt: async (id, data) => {
    try {
      const res = await fetch(`/api/prompts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update prompt');
      const prompt = await res.json();
      get().updatePromptInList(prompt);
      if (get().selectedPrompt?.id === id) {
        set({ selectedPrompt: prompt });
      }
      return prompt;
    } catch (error) {
      console.error('Failed to update prompt:', error);
      return null;
    }
  },

  deletePrompt: async (id) => {
    try {
      const res = await fetch(`/api/prompts/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete prompt');
      get().removePrompt(id);
      return true;
    } catch (error) {
      console.error('Failed to delete prompt:', error);
      return false;
    }
  },

  deleteReferenceImage: async (promptId, imageId) => {
    try {
      const res = await fetch(`/api/prompts/${promptId}/reference-images/${imageId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete image');
      const updatedRes = await fetch(`/api/prompts/${promptId}`);
      if (updatedRes.ok) {
        const prompt = await updatedRes.json();
        get().updatePromptInList(prompt);
        if (get().selectedPrompt?.id === promptId) {
          set({ selectedPrompt: prompt });
        }
      }
      return true;
    } catch (error) {
      console.error('Failed to delete image:', error);
      return false;
    }
  },

  deleteReferenceVideo: async (promptId, videoId) => {
    try {
      const res = await fetch(`/api/prompts/${promptId}/reference-videos/${videoId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete video');
      const updatedRes = await fetch(`/api/prompts/${promptId}`);
      if (updatedRes.ok) {
        const prompt = await updatedRes.json();
        get().updatePromptInList(prompt);
        if (get().selectedPrompt?.id === promptId) {
          set({ selectedPrompt: prompt });
        }
      }
      return true;
    } catch (error) {
      console.error('Failed to delete video:', error);
      return false;
    }
  },

  generateVideo: async (promptId) => {
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promptId }),
      });
      if (!res.ok) throw new Error('Failed to generate video');
      return true;
    } catch (error) {
      console.error('Failed to generate video:', error);
      return false;
    }
  },

  exportData: async () => {
    try {
      const res = await fetch('/api/import-export');
      if (!res.ok) throw new Error('Failed to export data');
      const data = await res.json();
      const dateStr = new Date().toISOString().split('T')[0];
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ar-prompt-studio-export-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export data:', error);
      throw error;
    }
  },

  importData: async (data) => {
    try {
      const res = await fetch('/api/import-export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to import data');
      const result = await res.json();
      // Refresh prompts after import
      await get().fetchPrompts();
      return true;
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  },
}));
