'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, Link, X, Image as ImageIcon, Film, Loader2, Youtube, Video, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTheme } from '@/lib/theme-provider';
import { toast } from 'sonner';

interface MediaUploadProps {
  promptId: string | null;
  type: 'image' | 'video';
  existingFiles?: Array<{
    id: string;
    url: string;
    fileName: string;
    platform?: string;
  }>;
  onDelete?: (fileId: string) => void;
  /** Called after a file/URL is successfully added so the parent can refresh */
  onAdded?: () => void;
}

type VideoPlatformChoice = 'auto' | 'youtube' | 'vimeo' | 'direct';

const PLATFORM_LABEL: Record<VideoPlatformChoice, string> = {
  auto: 'Auto-detect',
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  direct: 'Direct File (.mp4)',
};

export function MediaUpload({ promptId, type, existingFiles = [], onDelete, onAdded }: MediaUploadProps) {
  const { theme } = useTheme();
  const [storageType, setStorageType] = useState<'local' | 'external'>('local');
  const [externalUrl, setExternalUrl] = useState('');
  const [platform, setPlatform] = useState<VideoPlatformChoice>('auto');
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDelete = useCallback((fileId: string) => {
    if (!onDelete) return;
    // Guard against double-clicks: if this file is already being deleted, ignore.
    if (deletingIds.has(fileId)) return;
    setDeletingIds((prev) => new Set(prev).add(fileId));
    // The store's deleteReferenceImage/deleteReferenceVideo does an optimistic
    // update so the card disappears instantly, but we track the in-flight state
    // here too so the button shows a spinner and can't be re-triggered within
    // the same render tick.
    Promise.resolve(onDelete(fileId)).finally(() => {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(fileId);
        return next;
      });
    });
  }, [onDelete, deletingIds]);

  const uploadEndpoint = type === 'image' ? '/api/upload/image' : '/api/upload/video';
  const acceptTypes = type === 'image' ? 'image/*' : 'video/*';
  const Icon = type === 'image' ? ImageIcon : Film;
  const typeName = type === 'image' ? 'Image' : 'Video';
  const isVideo = type === 'video';

  const accentBorder = theme === 'dark' ? 'border-emerald-500/50' : 'border-blue-500/50';
  const accentBg = theme === 'dark' ? 'bg-emerald-500/5' : 'bg-blue-500/5';
  const hoverBorder = theme === 'dark' ? 'hover:border-emerald-500/30' : 'hover:border-blue-500/30';
  const hoverBg = theme === 'dark' ? 'hover:bg-secondary/30' : 'hover:bg-secondary/30';
  const loaderIcon = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const btnClass = theme === 'dark'
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
    : 'bg-blue-600 hover:bg-blue-500 text-white';

  const handleFileUpload = useCallback(async (file: File) => {
    if (!promptId) {
      toast.error('Please save the prompt first before uploading files.');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('promptId', promptId);
      formData.append('storageType', 'local');

      const res = await fetch(uploadEndpoint, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to upload ${typeName.toLowerCase()}`);
      }

      toast.success(`${typeName} uploaded successfully`);
      onAdded?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to upload ${typeName.toLowerCase()}`);
    } finally {
      setIsUploading(false);
    }
  }, [promptId, uploadEndpoint, typeName, onAdded]);

  const handleExternalUrl = useCallback(async () => {
    if (!promptId) {
      toast.error('Please save the prompt first before adding files.');
      return;
    }
    if (!externalUrl.trim()) {
      toast.error('Please enter a valid URL');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('promptId', promptId);
      formData.append('storageType', 'external');
      formData.append('externalUrl', externalUrl.trim());
      if (isVideo) {
        formData.append('platform', platform);
      }

      const res = await fetch(uploadEndpoint, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to add ${typeName.toLowerCase()}`);
      }

      toast.success(`${typeName} added successfully`);
      setExternalUrl('');
      onAdded?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to add ${typeName.toLowerCase()}`);
    } finally {
      setIsUploading(false);
    }
  }, [promptId, externalUrl, uploadEndpoint, typeName, isVideo, platform, onAdded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  }, [handleFileUpload]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
    e.target.value = '';
  }, [handleFileUpload]);

  // Render a platform badge for existing video files
  const renderPlatformBadge = (p?: string) => {
    if (!isVideo || !p) return null;
    if (p === 'youtube') {
      return (
        <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 border border-red-500/30 shrink-0">
          <Youtube className="w-2.5 h-2.5" />
          YouTube
        </span>
      );
    }
    if (p === 'vimeo') {
      return (
        <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-500 border border-cyan-500/30 shrink-0">
          <Video className="w-2.5 h-2.5" />
          Vimeo
        </span>
      );
    }
    if (p === 'link') {
      return (
        <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 border border-amber-500/30 shrink-0">
          <Globe className="w-2.5 h-2.5" />
          Link
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border/50 shrink-0">
        <Film className="w-2.5 h-2.5" />
        File
      </span>
    );
  };

  return (
    <div className="space-y-3">
      {/* Existing files */}
      {existingFiles.length > 0 && (
        <div className={`grid ${type === 'image' ? 'grid-cols-3' : 'grid-cols-1'} gap-2`}>
          {existingFiles.map((file) => (
            <div key={file.id} className="relative group rounded-md overflow-hidden border border-border/50 bg-secondary/30">
              {type === 'image' ? (
                <div className="aspect-square relative">
                  <img
                    src={file.url}
                    alt={file.fileName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // If the URL isn't a loadable image, show a fallback
                      const el = e.currentTarget;
                      el.style.display = 'none';
                      const fallback = el.nextElementSibling as HTMLElement | null;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                  <div
                    style={{ display: 'none' }}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-secondary text-muted-foreground p-1"
                  >
                    <Globe className="w-4 h-4" />
                    <span className="text-[9px] truncate w-full text-center px-1">{file.fileName}</span>
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[9px] underline text-blue-500"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Open ↗
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-2">
                  {file.platform === 'link' ? (
                    <Globe className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : (
                    <Film className="w-4 h-4 text-muted-foreground shrink-0" />
                  )}
                  <span className="text-xs text-foreground truncate flex-1">{file.fileName}</span>
                  {renderPlatformBadge(file.platform)}
                </div>
              )}
              {onDelete && (
                <button
                  onClick={() => handleDelete(file.id)}
                  disabled={deletingIds.has(file.id)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label={`Delete ${file.fileName}`}
                >
                  {deletingIds.has(file.id) ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <X className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload area */}
      <Tabs value={storageType} onValueChange={(v) => setStorageType(v as 'local' | 'external')}>
        <TabsList className="h-7">
          <TabsTrigger value="local" className="text-xs h-5 px-2 gap-1">
            <Upload className="w-3 h-3" />
            Local
          </TabsTrigger>
          <TabsTrigger value="external" className="text-xs h-5 px-2 gap-1">
            <Link className="w-3 h-3" />
            URL
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {storageType === 'local' ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all ${
            isDragOver
              ? `${accentBorder} ${accentBg}`
              : `border-border/50 ${hoverBorder} ${hoverBg}`
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={acceptTypes}
            onChange={handleFileSelect}
            className="hidden"
          />
          {isUploading ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <Loader2 className={`w-5 h-5 ${loaderIcon} animate-spin`} />
              <span className="text-xs text-muted-foreground">Uploading...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 py-1">
              <Icon className="w-5 h-5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                Drag & drop or click to browse
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {/* Platform selector (videos only) */}
          {isVideo && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground shrink-0 w-16">Platform</span>
              <Select value={platform} onValueChange={(v) => setPlatform(v as VideoPlatformChoice)}>
                <SelectTrigger className="h-8 text-xs flex-1 bg-secondary/50 border-border/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">{PLATFORM_LABEL.auto}</SelectItem>
                  <SelectItem value="youtube">
                    <span className="flex items-center gap-2">
                      <Youtube className="w-3.5 h-3.5 text-red-500" />
                      {PLATFORM_LABEL.youtube}
                    </span>
                  </SelectItem>
                  <SelectItem value="vimeo">
                    <span className="flex items-center gap-2">
                      <Video className="w-3.5 h-3.5 text-cyan-500" />
                      {PLATFORM_LABEL.vimeo}
                    </span>
                  </SelectItem>
                  <SelectItem value="direct">
                    <span className="flex items-center gap-2">
                      <Film className="w-3.5 h-3.5 text-muted-foreground" />
                      {PLATFORM_LABEL.direct}
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex gap-2">
            <Input
              placeholder={
                isVideo && platform === 'youtube'
                  ? 'Paste YouTube link (watch, youtu.be, shorts, embed)...'
                  : isVideo && platform === 'vimeo'
                  ? 'Paste Vimeo link (vimeo.com/123)...'
                  : isVideo && platform === 'direct'
                  ? 'Paste direct .mp4 / .webm URL...'
                  : isVideo
                  ? 'Paste any video/page link — YouTube, Vimeo, .mp4, or any website...'
                  : `Paste any image URL...`
              }
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              className="h-8 text-xs bg-secondary/50 border-border/50"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleExternalUrl();
              }}
            />
            <Button
              size="sm"
              onClick={handleExternalUrl}
              disabled={isUploading || !externalUrl.trim()}
              className={`h-8 ${btnClass} shrink-0`}
            >
              {isUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Add'}
            </Button>
          </div>

          {isVideo && platform === 'auto' && (
            <p className="text-[10px] text-muted-foreground/70 px-1">
              Auto-detect accepts <span className="font-medium">any link</span>: YouTube, Vimeo, direct video files, or any web page. If a page can&apos;t play inline, you&apos;ll get an &quot;Open original&quot; button.
            </p>
          )}
          {!isVideo && (
            <p className="text-[10px] text-muted-foreground/70 px-1">
              Accepts <span className="font-medium">any URL</span>. If it isn&apos;t an image, you&apos;ll get an &quot;Open&quot; link.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
