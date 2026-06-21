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
  platform: VideoPlatform;
  fileName: string;
  fileSize: number;
  duration: number;
}

export type VideoPlatform = 'direct' | 'youtube' | 'vimeo' | 'link';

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

export interface CategoryRef {
  id: string;
  name: string;
  icon: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  parentId: string | null;
  createdAt: string;
}

export type ColorLabel = 'none' | 'red' | 'green' | 'yellow' | 'blue' | 'purple';

export type ThumbnailType = 'auto' | 'image' | 'video';

export interface Prompt {
  id: string;
  serialNumber: number;
  title: string;
  promptText: string;
  negativePrompt: string;
  style: string;
  status: 'draft' | 'ready' | 'generating' | 'completed';
  category: string;
  isFavorite: boolean;
  colorLabel: ColorLabel;
  isHidden: boolean;
  thumbnailType: ThumbnailType;
  thumbnailMediaId: string | null;
  categoryId: string | null;
  categoryRef: CategoryRef | null;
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
  categoryId?: string | null;
  serialNumber?: number;
  isFavorite?: boolean;
  colorLabel?: ColorLabel;
  isHidden?: boolean;
  thumbnailType?: ThumbnailType;
  thumbnailMediaId?: string | null;
  tags?: string[];
}

export type SortOption =
  | 'newest'
  | 'oldest'
  | 'title-asc'
  | 'title-desc'
  | 'serial'
  | 'most-refs'
  | 'recently-updated'
  | 'favorites';

export type ViewMode = 'grid' | 'list';

export type ThemeOption = 'dark' | 'light';

// A playing video in the pop-up modal can be either a reference video or a generated video.
export interface PlayingVideo {
  url: string;
  fileName: string;
  kind: 'reference' | 'generated';
  platform?: VideoPlatform;
}
