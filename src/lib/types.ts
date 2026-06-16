export interface ReferenceImage {
  id: string;
  promptId: string;
  url: string;
  storageType: string;
  fileName: string;
  fileSize: number;
  width: number;
  height: number;
}

export interface ReferenceVideo {
  id: string;
  promptId: string;
  url: string;
  storageType: string;
  fileName: string;
  fileSize: number;
  duration: number;
}

export interface GeneratedVideo {
  id: string;
  promptId: string;
  url: string;
  fileName: string;
  fileSize: number;
  status: string;
}

export interface Tag {
  id: string;
  name: string;
}

export interface Prompt {
  id: string;
  serialNumber: number;
  title: string;
  promptText: string;
  negativePrompt: string;
  style: string;
  status: 'draft' | 'ready' | 'generating' | 'completed';
  category: string;
  referenceImages: ReferenceImage[];
  referenceVideos: ReferenceVideo[];
  generatedVideos: GeneratedVideo[];
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePromptData {
  title: string;
  promptText: string;
  negativePrompt?: string;
  style?: string;
  category?: string;
  serialNumber?: number;
  tags?: string[];
}

export type CategoryFilter = 'all' | 'cinematic' | 'animation' | 'abstract' | 'nature' | 'general';
export type SortOption = 'newest' | 'oldest' | 'title-asc' | 'title-desc' | 'serial' | 'most-refs' | 'recently-updated';
export type ThemeOption = 'dark' | 'light';
