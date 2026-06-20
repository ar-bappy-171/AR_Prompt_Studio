'use client';

import { useState } from 'react';
import {
  Camera,
  Film,
  Pencil,
  Play,
  Trash2,
  Image as ImageIcon,
  Video,
  Copy,
  Hash,
  Star,
  Sparkles,
  MoreHorizontal,
  Youtube,
  EyeOff,
  Check,
  Globe,
  ExternalLink,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { StatusBadge } from '@/components/status-badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import type { Prompt, ColorLabel, VideoPlatform, ThumbnailType } from '@/lib/types';
import { resolveVideoThumbnail } from '@/lib/video-platform';
import { ImageLightbox } from '@/components/image-lightbox';
import { toast } from 'sonner';

function formatSerialNumber(num: number): string {
  return `#${String(num).padStart(3, '0')}`;
}

const COLOR_DOT: Record<ColorLabel, string> = {
  none: '',
  red: 'bg-red-500',
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  blue: 'bg-blue-500',
  purple: 'bg-purple-500',
};

const COLOR_OPTIONS: { value: ColorLabel; label: string; dot: string }[] = [
  { value: 'none', label: 'No label', dot: 'bg-muted-foreground/40' },
  { value: 'red', label: 'Red', dot: 'bg-red-500' },
  { value: 'green', label: 'Green', dot: 'bg-green-500' },
  { value: 'yellow', label: 'Yellow', dot: 'bg-yellow-500' },
  { value: 'blue', label: 'Blue', dot: 'bg-blue-500' },
  { value: 'purple', label: 'Purple', dot: 'bg-purple-500' },
];

export function PromptDetail() {
  const {
    selectedPrompt,
    isDetailSheetOpen,
    setDetailSheetOpen,
    setSelectedPrompt,
    setEditingPrompt,
    setGenerateDialogOpen,
    deletePrompt,
    fetchPrompts,
    toggleFavorite,
    setColorLabel,
    setHidden,
    setThumbnail,
    setPlayingVideo,
  } = usePromptStore();
  const { theme } = useTheme();

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxStart, setLightboxStart] = useState(0);

  if (!selectedPrompt) return null;

  const accentBtnClass = theme === 'dark'
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
    : 'bg-blue-600 hover:bg-blue-500 text-white';

  const tagClass = theme === 'dark'
    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    : 'bg-blue-500/10 text-blue-600 border-blue-500/20';

  const iconAccentClass = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const iconTealClass = theme === 'dark' ? 'text-teal-400' : 'text-blue-400';
  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-600';

  const genBadgeCompleted = theme === 'dark'
    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    : 'bg-blue-500/20 text-blue-600 border-blue-500/30';

  const handleEdit = () => {
    setDetailSheetOpen(false);
    setEditingPrompt(selectedPrompt);
  };

  const handleGenerate = () => {
    setGenerateDialogOpen(true);
  };

  const handleDelete = async () => {
    const success = await deletePrompt(selectedPrompt.id);
    if (success) {
      toast.success('Prompt deleted');
      setDetailSheetOpen(false);
      setSelectedPrompt(null);
      fetchPrompts();
    } else {
      toast.error('Failed to delete prompt');
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(selectedPrompt.promptText);
      toast.success('Prompt copied to clipboard!');
    } catch {
      toast.error('Failed to copy prompt');
    }
  };

  const handlePlayVideo = (
    url: string,
    fileName: string,
    kind: 'reference' | 'generated',
    platform: VideoPlatform = 'direct'
  ) => {
    setPlayingVideo({ url, fileName, kind, platform });
  };

  const openLightbox = (start: number) => {
    setLightboxStart(start);
    setLightboxOpen(true);
  };

  const setThumbType = (type: ThumbnailType) => {
    let mediaId: string | null = null;
    if (type === 'video' && selectedPrompt.referenceVideos?.length) {
      mediaId = selectedPrompt.referenceVideos[0].id;
    } else if (type === 'image' && selectedPrompt.referenceImages?.length) {
      mediaId = selectedPrompt.referenceImages[0].id;
    }
    setThumbnail(selectedPrompt, type, mediaId);
  };

  return (
    <Sheet open={isDetailSheetOpen} onOpenChange={(open) => {
      setDetailSheetOpen(open);
      if (!open) setSelectedPrompt(null);
    }}>
      <SheetContent side="right" className="sm:max-w-lg w-full p-0 bg-card border-border/50">
        <ScrollArea className="h-full">
          <SheetHeader className="p-6 pb-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Hash className={`w-4 h-4 ${iconAccentClass}`} />
                  <span className={`text-sm font-bold ${accentText}`}>
                    {formatSerialNumber(selectedPrompt.serialNumber)}
                  </span>
                  {selectedPrompt.colorLabel !== 'none' && (
                    <span className={`w-3 h-3 rounded-full ${COLOR_DOT[selectedPrompt.colorLabel]}`} />
                  )}
                  <button
                    onClick={() => toggleFavorite(selectedPrompt)}
                    className={`flex items-center gap-1 text-xs ${selectedPrompt.isFavorite ? accentText : 'text-muted-foreground hover:text-foreground'}`}
                    title="Toggle favorite"
                  >
                    <Star className={`w-3.5 h-3.5 ${selectedPrompt.isFavorite ? 'fill-current' : ''}`} />
                    {selectedPrompt.isFavorite ? 'Favorite' : 'Not favorite'}
                  </button>
                </div>
                <SheetTitle className="text-lg leading-tight">{selectedPrompt.title}</SheetTitle>
                <SheetDescription className="text-xs capitalize flex items-center gap-1">
                  {selectedPrompt.categoryRef?.icon && <span>{selectedPrompt.categoryRef.icon}</span>}
                  {selectedPrompt.categoryRef?.name || selectedPrompt.category} · {selectedPrompt.style || 'No style'}
                </SheetDescription>
              </div>
              <StatusBadge status={selectedPrompt.status as Prompt['status']} />
            </div>
          </SheetHeader>

          <div className="px-6 pb-6 space-y-5">
            {/* Actions */}
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleGenerate}
                className={`${accentBtnClass} gap-1.5 flex-1`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generate
              </Button>
              <Button size="sm" variant="outline" onClick={handleEdit} className="gap-1.5">
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </Button>
              {/* Color label + delete in a "more" menu for compactness */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="outline" className="px-2">
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-card border-border/50">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Color Label</DropdownMenuLabel>
                  {COLOR_OPTIONS.map((opt) => (
                    <DropdownMenuItem
                      key={opt.value}
                      className="flex items-center gap-2 cursor-pointer py-1.5"
                      onClick={() => setColorLabel(selectedPrompt, opt.value)}
                    >
                      <span className={`w-3 h-3 rounded-full ${opt.dot}`} />
                      <span className="text-sm">{opt.label}</span>
                      {selectedPrompt.colorLabel === opt.value && (
                        <span className={`ml-auto text-xs ${accentText}`}>●</span>
                      )}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Thumbnail source</DropdownMenuLabel>
                  <DropdownMenuItem
                    className="flex items-center gap-2 cursor-pointer py-1.5"
                    disabled={(selectedPrompt.referenceVideos?.length || 0) === 0}
                    onClick={() => setThumbType('video')}
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span className="text-sm flex-1">Reference video</span>
                    {selectedPrompt.thumbnailType === 'video' && <Check className={`w-3 h-3 ${accentText}`} />}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="flex items-center gap-2 cursor-pointer py-1.5"
                    disabled={(selectedPrompt.referenceImages?.length || 0) === 0}
                    onClick={() => setThumbType('image')}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span className="text-sm flex-1">Reference image</span>
                    {selectedPrompt.thumbnailType === 'image' && <Check className={`w-3 h-3 ${accentText}`} />}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="flex items-center gap-2 cursor-pointer py-1.5"
                    onClick={() => setThumbnail(selectedPrompt, 'auto', null)}
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span className="text-sm flex-1">Auto</span>
                    {selectedPrompt.thumbnailType === 'auto' && <Check className={`w-3 h-3 ${accentText}`} />}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="flex items-center gap-2 cursor-pointer py-1.5"
                    onClick={() => setHidden(selectedPrompt, !selectedPrompt.isHidden)}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span className="text-sm">{selectedPrompt.isHidden ? 'Unhide from All' : 'Hide from All Prompts'}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem
                        className="flex items-center gap-2 cursor-pointer py-1.5 text-destructive focus:text-destructive"
                        onSelect={(e) => e.preventDefault()}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="text-sm">Delete prompt</span>
                      </DropdownMenuItem>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-card border-border/50">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Prompt</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete &quot;{selectedPrompt.title}&quot;? This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <Separator className="bg-border/50" />

            {/* Prompt Text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-foreground">Prompt</h4>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCopyPrompt}
                  className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Copy className="w-3 h-3" />
                  Copy
                </Button>
              </div>
              <div className="rounded-lg bg-secondary/30 p-3 text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                {selectedPrompt.promptText}
              </div>
            </div>

            {/* Negative Prompt */}
            {selectedPrompt.negativePrompt && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-foreground">Negative Prompt</h4>
                <div className="rounded-lg bg-secondary/30 p-3 text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {selectedPrompt.negativePrompt}
                </div>
              </div>
            )}

            {/* Tags */}
            {selectedPrompt.tags && selectedPrompt.tags.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-foreground">Tags</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedPrompt.tags.map((tag) => (
                    <Badge key={tag.id} variant="secondary" className={tagClass}>
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Separator className="bg-border/50" />

            {/* Reference Images */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <Camera className={`w-4 h-4 ${iconAccentClass}`} />
                Reference Images
                <span className="text-xs text-muted-foreground">({selectedPrompt.referenceImages?.length || 0})</span>
              </h4>
              {selectedPrompt.referenceImages && selectedPrompt.referenceImages.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {selectedPrompt.referenceImages.map((img, idx) => {
                    const isThumb = selectedPrompt.thumbnailMediaId === img.id ||
                      (!selectedPrompt.thumbnailMediaId && selectedPrompt.thumbnailType === 'image' && idx === 0);
                    return (
                      <button
                        key={img.id}
                        onClick={() => openLightbox(idx)}
                        className="relative rounded-lg overflow-hidden border border-border/50 bg-secondary/20 hover:border-border transition-colors text-left group/img"
                        title="Click to zoom"
                      >
                        <div className="aspect-square relative">
                          <img
                            src={img.url}
                            alt={img.fileName}
                            className="w-full h-full object-cover transition-transform group-hover/img:scale-105"
                            onError={(e) => {
                              const el = e.currentTarget;
                              el.style.display = 'none';
                              const fb = el.nextElementSibling as HTMLElement | null;
                              if (fb) fb.style.display = 'flex';
                            }}
                          />
                          <div
                            style={{ display: 'none' }}
                            className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-secondary text-muted-foreground p-2"
                          >
                            <Globe className="w-5 h-5" />
                            <span className="text-[9px] truncate w-full text-center">{img.fileName}</span>
                            <a
                              href={img.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[9px] underline text-blue-500 flex items-center gap-0.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              Open <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                          {/* Thumbnail badge */}
                          {isThumb && (
                            <span className={`absolute top-1 left-1 text-[9px] px-1.5 py-0.5 rounded ${theme === 'dark' ? 'bg-emerald-500/80' : 'bg-blue-500/80'} text-white`}>
                              Thumbnail
                            </span>
                          )}
                          {/* Zoom affordance */}
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity">
                            <ImageIcon className="w-5 h-5 text-white" />
                          </div>
                        </div>
                        <div className="p-1.5">
                          <p className="text-[10px] text-muted-foreground truncate">{img.fileName}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 rounded-lg border border-dashed border-border/50 bg-secondary/20">
                  <ImageIcon className="w-6 h-6 text-muted-foreground/40 mb-1" />
                  <p className="text-xs text-muted-foreground">No reference images</p>
                </div>
              )}
            </div>

            {/* Reference Videos — click to open in pop-up modal */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <Film className={`w-4 h-4 ${iconTealClass}`} />
                Reference Videos
                <span className="text-xs text-muted-foreground">({selectedPrompt.referenceVideos?.length || 0})</span>
              </h4>
              {selectedPrompt.referenceVideos && selectedPrompt.referenceVideos.length > 0 ? (
                <div className="space-y-2">
                  {selectedPrompt.referenceVideos.map((vid) => {
                    const vidPlatform = (vid.platform as VideoPlatform) || 'direct';
                    const thumb = resolveVideoThumbnail(vid.url, vidPlatform);
                    const PlatformIcon = vidPlatform === 'youtube' ? Youtube : vidPlatform === 'vimeo' ? Video : vidPlatform === 'link' ? Globe : Film;
                    return (
                      <button
                        key={vid.id}
                        onClick={() => handlePlayVideo(vid.url, vid.fileName, 'reference', vidPlatform)}
                        className="w-full rounded-lg overflow-hidden border border-border/50 bg-secondary/20 hover:border-border transition-colors text-left group/vid"
                      >
                        <div className="relative aspect-video bg-black/50">
                          {vidPlatform === 'direct' ? (
                            <video
                              src={vid.url}
                              className="w-full h-full object-cover"
                              preload="metadata"
                              muted
                            />
                          ) : thumb ? (
                            <img
                              src={thumb}
                              alt={vid.fileName}
                              className="w-full h-full object-cover"
                            />
                          ) : vidPlatform === 'link' ? (
                            <div className={`w-full h-full flex flex-col items-center justify-center gap-1 bg-gradient-to-br ${theme === 'dark' ? 'from-amber-500/15 to-secondary' : 'from-amber-500/10 to-secondary'}`}>
                              <Globe className={`w-7 h-7 ${theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}`} />
                              <span className="text-[10px] text-muted-foreground px-2 text-center truncate max-w-full">{vid.fileName}</span>
                              <span className="text-[9px] text-muted-foreground/70 flex items-center gap-1">
                                <ExternalLink className="w-2.5 h-2.5" />
                                Click to open
                              </span>
                            </div>
                          ) : (
                            <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${theme === 'dark' ? 'from-emerald-500/20 to-teal-500/20' : 'from-blue-500/20 to-blue-400/20'}`}>
                              <PlatformIcon className={`w-8 h-8 ${accentText}`} />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/vid:opacity-100 transition-opacity">
                            <div className={`w-10 h-10 rounded-full ${theme === 'dark' ? 'bg-emerald-500/90' : 'bg-blue-500/90'} flex items-center justify-center`}>
                              <Play className="w-4 h-4 text-white fill-white" />
                            </div>
                          </div>
                          {/* Platform badge */}
                          {vidPlatform !== 'direct' && (
                            <span className="absolute top-1.5 left-1.5 flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-black/60 text-white backdrop-blur-sm">
                              <PlatformIcon className="w-2.5 h-2.5" />
                              {vidPlatform === 'youtube' ? 'YouTube' : vidPlatform === 'vimeo' ? 'Vimeo' : 'Web Link'}
                            </span>
                          )}
                        </div>
                        <div className="p-1.5 flex items-center gap-1.5">
                          <PlatformIcon className="w-3 h-3 text-muted-foreground shrink-0" />
                          <p className="text-[10px] text-muted-foreground truncate flex-1">{vid.fileName}</p>
                          <span className="text-[10px] text-muted-foreground">
                            {vidPlatform === 'link' ? 'Open' : 'Play'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 rounded-lg border border-dashed border-border/50 bg-secondary/20">
                  <Video className="w-6 h-6 text-muted-foreground/40 mb-1" />
                  <p className="text-xs text-muted-foreground">No reference videos</p>
                </div>
              )}
            </div>

            <Separator className="bg-border/50" />

            {/* Generated Videos — click to open in pop-up modal */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <Sparkles className={`w-4 h-4 ${iconAccentClass}`} />
                Generated Videos
                <span className="text-xs text-muted-foreground">({selectedPrompt.generatedVideos?.length || 0})</span>
              </h4>
              {selectedPrompt.generatedVideos && selectedPrompt.generatedVideos.length > 0 ? (
                <div className="space-y-2">
                  {selectedPrompt.generatedVideos.map((gen) => (
                    <button
                      key={gen.id}
                      onClick={() => handlePlayVideo(gen.url, gen.fileName, 'generated')}
                      className="w-full rounded-lg overflow-hidden border border-border/50 bg-secondary/20 hover:border-border transition-colors text-left group/gen"
                    >
                      <div className="relative aspect-video bg-black/50">
                        <video
                          src={gen.url}
                          className="w-full h-full object-cover"
                          preload="metadata"
                          muted
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/gen:opacity-100 transition-opacity">
                          <div className={`w-10 h-10 rounded-full ${theme === 'dark' ? 'bg-emerald-500/90' : 'bg-blue-500/90'} flex items-center justify-center`}>
                            <Play className="w-4 h-4 text-white fill-white" />
                          </div>
                        </div>
                      </div>
                      <div className="p-2 flex items-center justify-between">
                        <p className="text-xs text-muted-foreground truncate">{gen.fileName}</p>
                        <Badge variant="outline" className={`text-[10px] ${
                          gen.status === 'completed' ? genBadgeCompleted : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                        }`}>
                          {gen.status}
                        </Badge>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 rounded-lg border border-dashed border-border/50 bg-secondary/20">
                  <Film className="w-6 h-6 text-muted-foreground/40 mb-1" />
                  <p className="text-xs text-muted-foreground">No generated videos yet</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleGenerate}
                    className={`mt-2 ${theme === 'dark' ? 'text-emerald-400 hover:bg-emerald-500/10' : 'text-blue-500 hover:bg-blue-500/10'} text-xs h-7`}
                  >
                    Generate one now
                  </Button>
                </div>
              )}
            </div>

            {/* Metadata */}
            <Separator className="bg-border/50" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p>Serial: {formatSerialNumber(selectedPrompt.serialNumber)}</p>
              <p>Created: {new Date(selectedPrompt.createdAt).toLocaleDateString()}</p>
              <p>Updated: {new Date(selectedPrompt.updatedAt).toLocaleDateString()}</p>
              {selectedPrompt.isHidden && (
                <p className="flex items-center gap-1 text-amber-500">
                  <EyeOff className="w-3 h-3" />
                  Hidden from All Prompts (visible only in its category)
                </p>
              )}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>

      {/* Image lightbox (#18) */}
      <ImageLightbox
        images={(selectedPrompt.referenceImages ?? []).map((im) => ({ url: im.url, fileName: im.fileName }))}
        open={lightboxOpen}
        startIndex={lightboxStart}
        onClose={() => setLightboxOpen(false)}
      />
    </Sheet>
  );
}
