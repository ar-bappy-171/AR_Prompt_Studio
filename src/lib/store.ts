import { create } from 'zustand';
import type {
  Prompt,
  CreatePromptData,
  SortOption,
  Category,
  ColorLabel,
  PlayingVideo,
  ViewMode,
  ThumbnailType,
} from './types';

interface PromptStore {
  prompts: Prompt[];
  categories: Category[];
  selectedPrompt: Prompt | null;
  searchQuery: string;
  categoryFilter: string; // 'all' | categoryId
  favoritesOnly: boolean;
  showHidden: boolean; // when false (default), hidden prompts are excluded from "All" view
  sortBy: SortOption;
  viewMode: ViewMode; // grid | list (#17)
  isCreateDialogOpen: boolean;
  isDetailSheetOpen: boolean;
  isGenerateDialogOpen: boolean;
  isCategoryDialogOpen: boolean;
  playingVideo: PlayingVideo | null;
  editingPrompt: Prompt | null;
  isLoading: boolean;

  // Actions
  setPrompts: (prompts: Prompt[]) => void;
  addPrompt: (prompt: Prompt) => void;
  updatePromptInList: (prompt: Prompt) => void;
  removePrompt: (id: string) => void;
  setSelectedPrompt: (prompt: Prompt | null) => void;
  setSearchQuery: (query: string) => void;
  setCategoryFilter: (filter: string) => void;
  setFavoritesOnly: (value: boolean) => void;
  setShowHidden: (value: boolean) => void;
  setSortBy: (sort: SortOption) => void;
  setViewMode: (mode: ViewMode) => void;
  setCreateDialogOpen: (open: boolean) => void;
  setDetailSheetOpen: (open: boolean) => void;
  setGenerateDialogOpen: (open: boolean) => void;
  setCategoryDialogOpen: (open: boolean) => void;
  setPlayingVideo: (video: PlayingVideo | null) => void;
  setEditingPrompt: (prompt: Prompt | null) => void;
  setIsLoading: (loading: boolean) => void;

  // Fetch
  fetchPrompts: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  createPrompt: (data: CreatePromptData) => Promise<Prompt | null>;
  updatePrompt: (id: string, data: Partial<CreatePromptData>) => Promise<Prompt | null>;
  /** Re-fetch a single prompt by id and update both the list + editingPrompt (used after media uploads) */
  refreshPrompt: (id: string) => Promise<void>;
  deletePrompt: (id: string) => Promise<boolean>;
  toggleFavorite: (prompt: Prompt) => Promise<void>;
  setColorLabel: (prompt: Prompt, color: ColorLabel) => Promise<void>;
  setHidden: (prompt: Prompt, hidden: boolean) => Promise<void>;
  setThumbnail: (prompt: Prompt, type: ThumbnailType, mediaId: string | null) => Promise<void>;
  createCategory: (data: { name: string; icon?: string; parentId?: string | null }) => Promise<Category | null>;
  updateCategory: (id: string, data: { name?: string; icon?: string; parentId?: string | null }) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  deleteReferenceImage: (promptId: string, imageId: string) => Promise<boolean>;
  deleteReferenceVideo: (promptId: string, videoId: string) => Promise<boolean>;
  generateVideo: (promptId: string) => Promise<boolean>;

  // Import/Export
  exportData: () => Promise<void>;
  importData: (data: { version: string; prompts: unknown[]; categories?: unknown[] }) => Promise<boolean>;
}

export const usePromptStore = create<PromptStore>((set, get) => ({
  prompts: [],
  categories: [],
  selectedPrompt: null,
  searchQuery: '',
  categoryFilter: 'all',
  favoritesOnly: false,
  showHidden: false,
  sortBy: 'newest',
  viewMode: 'grid',
  isCreateDialogOpen: false,
  isDetailSheetOpen: false,
  isGenerateDialogOpen: false,
  isCategoryDialogOpen: false,
  playingVideo: null,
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
  setCategoryFilter: (filter) => {
    set({ categoryFilter: filter });
    get().fetchPrompts();
  },
  setFavoritesOnly: (value) => set({ favoritesOnly: value }),
  setShowHidden: (value) => {
    set({ showHidden: value });
    get().fetchPrompts();
  },
  setSortBy: (sort) => {
    set({ sortBy: sort });
    get().fetchPrompts();
  },
  setViewMode: (mode) => set({ viewMode: mode }),
  setCreateDialogOpen: (open) => set({ isCreateDialogOpen: open, editingPrompt: open ? get().editingPrompt : null }),
  setDetailSheetOpen: (open) => set({ isDetailSheetOpen: open }),
  setGenerateDialogOpen: (open) => set({ isGenerateDialogOpen: open }),
  setCategoryDialogOpen: (open) => set({ isCategoryDialogOpen: open }),
  setPlayingVideo: (video) => set({ playingVideo: video }),
  setEditingPrompt: (prompt) => set({ editingPrompt: prompt, isCreateDialogOpen: !!prompt }),
  setIsLoading: (loading) => set({ isLoading: loading }),

  fetchPrompts: async () => {
    set({ isLoading: true });
    try {
      const sortBy = get().sortBy;
      const params = new URLSearchParams();
      params.set('sort', sortBy);
      if (get().favoritesOnly) params.set('favorite', 'true');
      // Hidden prompt handling:
      // - When a specific category is selected, the backend includes hidden prompts
      //   (they live in their category). We pass categoryId so the server filters correctly.
      // - For the "All" view, hidden prompts are excluded unless showHidden is true.
      const cat = get().categoryFilter;
      if (cat !== 'all') params.set('categoryId', cat);
      if (get().showHidden) params.set('showHidden', 'true');
      const res = await fetch(`/api/prompts?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch prompts');
      const data = await res.json();
      set({ prompts: data, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch prompts:', error);
      set({ isLoading: false });
    }
  },

  fetchCategories: async () => {
    try {
      const res = await fetch('/api/categories');
      if (!res.ok) throw new Error('Failed to fetch categories');
      const data = await res.json();
      set({ categories: data });
    } catch (error) {
      console.error('Failed to fetch categories:', error);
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
      // If the update affects server-side filtering (hidden state or category
      // membership), re-fetch so the visible list stays consistent.
      if (data.isHidden !== undefined || data.categoryId !== undefined) {
        await get().fetchPrompts();
      }
      return prompt;
    } catch (error) {
      console.error('Failed to update prompt:', error);
      return null;
    }
  },

  refreshPrompt: async (id) => {
    try {
      const res = await fetch(`/api/prompts/${id}`);
      if (!res.ok) return;
      const prompt = await res.json();
      get().updatePromptInList(prompt);
      // If this prompt is currently being edited, update editingPrompt too
      // so the media-upload component shows the new file immediately.
      if (get().editingPrompt?.id === id) {
        set({ editingPrompt: prompt });
      }
      if (get().selectedPrompt?.id === id) {
        set({ selectedPrompt: prompt });
      }
    } catch (error) {
      console.error('Failed to refresh prompt:', error);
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

  toggleFavorite: async (prompt) => {
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite: !prompt.isFavorite }),
      });
      if (!res.ok) throw new Error('Failed to toggle favorite');
      const updated = await res.json();
      get().updatePromptInList(updated);
      if (get().selectedPrompt?.id === prompt.id) {
        set({ selectedPrompt: updated });
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  },

  setColorLabel: async (prompt, color) => {
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ colorLabel: color }),
      });
      if (!res.ok) throw new Error('Failed to set color label');
      const updated = await res.json();
      get().updatePromptInList(updated);
      if (get().selectedPrompt?.id === prompt.id) {
        set({ selectedPrompt: updated });
      }
    } catch (error) {
      console.error('Failed to set color label:', error);
    }
  },

  setHidden: async (prompt, hidden) => {
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isHidden: hidden }),
      });
      if (!res.ok) throw new Error('Failed to set hidden state');
      const updated = await res.json();
      get().updatePromptInList(updated);
      if (get().selectedPrompt?.id === prompt.id) {
        set({ selectedPrompt: updated });
      }
      // Re-fetch because hidden prompts are filtered server-side for the "All" view
      await get().fetchPrompts();
    } catch (error) {
      console.error('Failed to set hidden state:', error);
    }
  },

  setThumbnail: async (prompt, type, mediaId) => {
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thumbnailType: type, thumbnailMediaId: mediaId }),
      });
      if (!res.ok) throw new Error('Failed to set thumbnail');
      const updated = await res.json();
      get().updatePromptInList(updated);
      if (get().selectedPrompt?.id === prompt.id) {
        set({ selectedPrompt: updated });
      }
    } catch (error) {
      console.error('Failed to set thumbnail:', error);
    }
  },

  createCategory: async (data) => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create category');
      const category = await res.json();
      await get().fetchCategories();
      return category;
    } catch (error) {
      console.error('Failed to create category:', error);
      return null;
    }
  },

  updateCategory: async (id, data) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update category');
      await get().fetchCategories();
      return true;
    } catch (error) {
      console.error('Failed to update category:', error);
      return false;
    }
  },

  deleteCategory: async (id) => {
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete category');
      await get().fetchCategories();
      return true;
    } catch (error) {
      console.error('Failed to delete category:', error);
      return false;
    }
  },

  deleteReferenceImage: async (promptId, imageId) => {
    // Optimistic update: remove the image from the prompt's referenceImages
    // array IMMEDIATELY so the card disappears and can't be clicked again
    // (prevents the double-click → 404 error toast bug).
    const optimisticRemove = (p: Prompt): Prompt => ({
      ...p,
      referenceImages: p.referenceImages.filter((img) => img.id !== imageId),
      // If this image was the chosen thumbnail media, clear the pointer
      thumbnailMediaId: p.thumbnailMediaId === imageId ? null : p.thumbnailMediaId,
    });
    set((state) => ({
      prompts: state.prompts.map((p) => (p.id === promptId ? optimisticRemove(p) : p)),
      selectedPrompt: state.selectedPrompt?.id === promptId
        ? optimisticRemove(state.selectedPrompt)
        : state.selectedPrompt,
      editingPrompt: state.editingPrompt?.id === promptId
        ? optimisticRemove(state.editingPrompt)
        : state.editingPrompt,
    }));

    try {
      const res = await fetch(`/api/prompts/${promptId}/reference-images/${imageId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete image');
      // Re-fetch the canonical prompt state to stay in sync with the server
      const updatedRes = await fetch(`/api/prompts/${promptId}`);
      if (updatedRes.ok) {
        const prompt = await updatedRes.json();
        get().updatePromptInList(prompt);
        if (get().selectedPrompt?.id === promptId) {
          set({ selectedPrompt: prompt });
        }
        if (get().editingPrompt?.id === promptId) {
          set({ editingPrompt: prompt });
        }
      }
      return true;
    } catch (error) {
      console.error('Failed to delete image:', error);
      // On failure, re-fetch to restore the real server state
      await get().refreshPrompt(promptId);
      return false;
    }
  },

  deleteReferenceVideo: async (promptId, videoId) => {
    // Optimistic update: remove the video from the prompt's referenceVideos
    // array IMMEDIATELY so the card disappears and can't be clicked again
    // (prevents the double-click → 404 error toast bug).
    const optimisticRemove = (p: Prompt): Prompt => ({
      ...p,
      referenceVideos: p.referenceVideos.filter((vid) => vid.id !== videoId),
      thumbnailMediaId: p.thumbnailMediaId === videoId ? null : p.thumbnailMediaId,
    });
    set((state) => ({
      prompts: state.prompts.map((p) => (p.id === promptId ? optimisticRemove(p) : p)),
      selectedPrompt: state.selectedPrompt?.id === promptId
        ? optimisticRemove(state.selectedPrompt)
        : state.selectedPrompt,
      editingPrompt: state.editingPrompt?.id === promptId
        ? optimisticRemove(state.editingPrompt)
        : state.editingPrompt,
    }));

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
        if (get().editingPrompt?.id === promptId) {
          set({ editingPrompt: prompt });
        }
      }
      return true;
    } catch (error) {
      console.error('Failed to delete video:', error);
      await get().refreshPrompt(promptId);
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
      await Promise.all([get().fetchPrompts(), get().fetchCategories()]);
      return true;
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  },
}));
