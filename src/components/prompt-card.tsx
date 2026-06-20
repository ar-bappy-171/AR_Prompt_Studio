'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  Film,
  Pencil,
  Play,
  Copy,
  Star,
  Trash2,
  Sparkles,
  Video as VideoIcon,
  EyeOff,
  ImageIcon,
  Check,
  Globe,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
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
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import { resolveThumbnail } from '@/lib/thumbnail';
import type { Prompt, ColorLabel, ThumbnailType } from '@/lib/types';
import { toast } from 'sonner';

interface PromptCardProps {
  prompt: Prompt;
  onEdit: (prompt: Prompt) => void;
  onSelect: (prompt: Prompt) => void;
  onGenerate: (prompt: Prompt) => void;
  /** When provided, clicking a reference image opens the lightbox instead of the detail sheet */
  onImageZoom?: (images: Array<{ url: string; fileName: string }>, start: number) => void;
}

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

export function PromptCard({ prompt, onEdit, onSelect, onGenerate, onImageZoom }: PromptCardProps) {
  const { theme } = useTheme();
  const {
    toggleFavorite,
    setColorLabel,
    deletePrompt,
    fetchPrompts,
    setPlayingVideo,
    setThumbnail,
    setHidden,
    viewMode,
  } = usePromptStore();

  const thumbnail = resolveThumbnail(prompt);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovering, setHovering] = useState(false);

  const isList = viewMode === 'list';

  const accentBg = theme === 'dark' ? 'from-emerald-500/20 via-teal-500/10' : 'from-blue-500/20 via-blue-400/10';
  const accentIcon = theme === 'dark' ? 'text-emerald-500/40' : 'text-blue-500/40';
  const tagBg = theme === 'dark' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20';
  const genBtnBg = theme === 'dark' ? 'bg-emerald-500/80 hover:bg-emerald-500' : 'bg-blue-500/80 hover:bg-blue-500';
  const shadowHover = theme === 'dark' ? 'hover:shadow-emerald-500/5' : 'hover:shadow-blue-500/5';
  const serialBadge = theme === 'dark' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/15 text-blue-600';
  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const hiddenBadge = theme === 'dark' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-amber-500/15 text-amber-700 border-amber-500/30';

  const hasVideo = (prompt.referenceVideos?.length || 0) > 0 || (prompt.generatedVideos?.length || 0) > 0;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(prompt.promptText);
      toast.success('Prompt copied to clipboard!');
    } catch {
      toast.error('Failed to copy prompt');
    }
  };

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(prompt);
  };

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const refVid = prompt.referenceVideos?.[0];
    const genVid = prompt.generatedVideos?.[0];
    if (refVid) {
      setPlayingVideo({
        url: refVid.url,
        fileName: refVid.fileName,
        kind: 'reference',
        platform: (refVid.platform as 'direct' | 'youtube' | 'vimeo' | 'link') || 'direct',
      });
    } else if (genVid) {
      setPlayingVideo({ url: genVid.url, fileName: genVid.fileName, kind: 'generated', platform: 'direct' });
    } else {
      toast.error('No video available to play');
    }
  };

  const handleDelete = async () => {
    const success = await deletePrompt(prompt.id);
    if (success) {
      toast.success('Prompt deleted');
      fetchPrompts();
    } else {
      toast.error('Failed to delete prompt');
    }
  };

  const handleThumbnailClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // If it's an image thumbnail + lightbox available, open lightbox
    if (thumbnail.kind === 'image' && onImageZoom && (prompt.referenceImages?.length || 0) > 0) {
      const imgs = (prompt.referenceImages ?? []).map((im) => ({ url: im.url, fileName: im.fileName }));
      const start = Math.max(0, imgs.findIndex((im) => im.url === thumbnail.url));
      onImageZoom(imgs, start);
    } else if (thumbnail.kind === 'video') {
      // open video modal
      handlePlay(e);
    }
  };

  const handleThumbPreview = () => {
    if (thumbnail.kind === 'video' && videoRef.current && thumbnail.autoplay) {
      if (hovering) {
        videoRef.current.play().catch(() => {});
      } else {
        videoRef.current.pause();
      }
    }
  };

  const setThumbType = (type: ThumbnailType) => {
    // Pick the first media id of that type as the pinned media
    let mediaId: string | null = null;
    if (type === 'video' && prompt.referenceVideos?.length) {
      mediaId = prompt.referenceVideos[0].id;
    } else if (type === 'image' && prompt.referenceImages?.length) {
      mediaId = prompt.referenceImages[0].id;
    }
    setThumbnail(prompt, type, mediaId);
  };

  // ---------- Thumbnail renderer (shared by grid + list) ----------
  const renderThumbnail = (aspectClass: string) => {
    return (
      <div
        className={`relative ${aspectClass} overflow-hidden bg-secondary/30`}
        onMouseEnter={() => { setHovering(true); handleThumbPreview(); }}
        onMouseLeave={() => { setHovering(false); handleThumbPreview(); }}
      >
        {thumbnail.kind === 'image' && thumbnail.url ? (
          <img
            src={thumbnail.url}
            alt={prompt.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-zoom-in"
            onClick={handleThumbnailClick}
            loading="lazy"
          />
        ) : thumbnail.kind === 'video' && thumbnail.autoplay && thumbnail.url ? (
          <video
            ref={videoRef}
            src={thumbnail.url}
            className="w-full h-full object-cover"
            muted
            loop
            playsInline
            preload="metadata"
            poster={thumbnail.poster || undefined}
            onClick={(e) => { e.stopPropagation(); handlePlay(e); }}
          />
        ) : thumbnail.kind === 'video' && thumbnail.poster ? (
          <img
            src={thumbnail.poster}
            alt={prompt.title}
            className="w-full h-full object-cover cursor-pointer"
            onClick={(e) => { e.stopPropagation(); handlePlay(e); }}
            loading="lazy"
          />
        ) : thumbnail.kind === 'video' && thumbnail.platform === 'link' ? (
          // Arbitrary web-page reference: show a Globe placeholder with a play affordance
          <div
            className={`w-full h-full bg-gradient-to-br ${accentBg} to-secondary flex flex-col items-center justify-center gap-1 cursor-pointer`}
            onClick={(e) => { e.stopPropagation(); handlePlay(e); }}
          >
            <Globe className={`w-8 h-8 ${accentIcon}`} />
            <span className="text-[10px] text-muted-foreground px-2 text-center truncate max-w-full">
              {(() => {
                try { return new URL(thumbnail.url || '').hostname.replace(/^www\./, ''); }
                catch { return 'Web link'; }
              })()}
            </span>
          </div>
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${accentBg} to-secondary flex items-center justify-center`}>
            <Film className={`w-8 h-8 ${accentIcon}`} />
          </div>
        )}

        {/* Small "video" indicator when autoplaying */}
        {thumbnail.kind === 'video' && (
          <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-black/60 text-white backdrop-blur-sm">
            <VideoIcon className="w-2.5 h-2.5" />
            Video
          </span>
        )}

        {/* Top overlay row */}
        <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1 pointer-events-none">
          <div className="flex items-center gap-1 pointer-events-auto">
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${serialBadge} backdrop-blur-sm`}>
              {formatSerialNumber(prompt.serialNumber)}
            </span>
            {prompt.colorLabel !== 'none' && (
              <span className={`w-3 h-3 rounded-full ${COLOR_DOT[prompt.colorLabel]} ring-2 ring-card/50`} />
            )}
            {prompt.isHidden && (
              <span className={`flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded-md border ${hiddenBadge} backdrop-blur-sm`}>
                <EyeOff className="w-2.5 h-2.5" />
                Hidden
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 pointer-events-auto">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleFavorite}
              className={`w-6 h-6 rounded-md flex items-center justify-center backdrop-blur-sm transition-colors ${
                prompt.isFavorite
                  ? `${accentText} ${theme === 'dark' ? 'bg-emerald-500/20' : 'bg-blue-500/15'}`
                  : 'text-white/80 bg-black/30 hover:bg-black/50'
              }`}
              title={prompt.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Star className={`w-3.5 h-3.5 ${prompt.isFavorite ? 'fill-current' : ''}`} />
            </motion.button>
            <div className="rounded-md backdrop-blur-sm">
              <StatusBadge status={prompt.status as Prompt['status']} />
            </div>
          </div>
        </div>

        {/* Hover overlay actions */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
          {hasVideo && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePlay}
              className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
              title="Play video"
            >
              <Play className="w-4 h-4" />
            </motion.button>
          )}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onEdit(prompt); }}
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
            title="Edit prompt"
          >
            <Pencil className="w-4 h-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onGenerate(prompt); }}
            className={`w-10 h-10 rounded-full ${genBtnBg} flex items-center justify-center text-white transition-colors`}
            title="Generate video"
          >
            <Sparkles className="w-4 h-4" />
          </motion.button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="w-10 h-10 rounded-full bg-destructive/80 hover:bg-destructive flex items-center justify-center text-white transition-colors"
                title="Delete prompt"
              >
                <Trash2 className="w-4 h-4" />
              </motion.button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card border-border/50" onClick={(e) => e.stopPropagation()}>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Prompt</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete &quot;{prompt.title}&quot;? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={(e) => e.stopPropagation()}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={(e) => { e.stopPropagation(); handleDelete(); }}
                  className="bg-destructive text-white hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    );
  };

  // ---------- List layout ----------
  if (isList) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18 }}
        className={`group relative rounded-xl border border-border/50 bg-card overflow-hidden cursor-pointer shadow-sm ${shadowHover} hover:shadow-md transition-shadow flex`}
        onClick={() => onSelect(prompt)}
      >
        {/* Thumbnail (left) */}
        <div className="w-32 sm:w-44 shrink-0">
          {renderThumbnail('aspect-video w-full h-full')}
        </div>

        {/* Content (right) */}
        <div className="flex-1 min-w-0 p-3 sm:p-4 flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-sm text-foreground truncate flex-1">{prompt.title}</h3>
            <div className="flex items-center gap-1 shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                    title="Color label"
                  >
                    {prompt.colorLabel === 'none' ? (
                      <span className="w-3 h-3 rounded-full border border-muted-foreground/40" />
                    ) : (
                      <span className={`w-3 h-3 rounded-full ${COLOR_DOT[prompt.colorLabel]}`} />
                    )}
                  </motion.button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40 bg-card border-border/50" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Color Label</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {COLOR_OPTIONS.map((opt) => (
                    <DropdownMenuItem
                      key={opt.value}
                      className="flex items-center gap-2 cursor-pointer py-1.5"
                      onClick={() => setColorLabel(prompt, opt.value)}
                    >
                      <span className={`w-3 h-3 rounded-full ${opt.dot}`} />
                      <span className="text-sm">{opt.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleCopy}
                className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                title="Copy prompt text"
              >
                <Copy className="w-3.5 h-3.5" />
              </motion.button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {prompt.promptText}
          </p>
          {prompt.tags && prompt.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {prompt.tags.slice(0, 4).map((tag) => (
                <Badge key={tag.id} variant="secondary" className={`text-[10px] h-5 px-1.5 ${tagBg}`}>
                  {tag.name}
                </Badge>
              ))}
              {prompt.tags.length > 4 && (
                <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
                  +{prompt.tags.length - 4}
                </Badge>
              )}
            </div>
          )}
          <div className="flex items-center gap-3 pt-0.5 text-xs text-muted-foreground mt-auto">
            <span className="flex items-center gap-1">
              <Camera className="w-3 h-3" />
              {prompt.referenceImages?.length || 0}
            </span>
            <span className="flex items-center gap-1">
              <Film className="w-3 h-3" />
              {prompt.referenceVideos?.length || 0}
            </span>
            {(prompt.generatedVideos?.length || 0) > 0 && (
              <span className={`flex items-center gap-1 ${accentText}`}>
                <VideoIcon className="w-3 h-3" />
                {prompt.generatedVideos.length}
              </span>
            )}
            <span className="ml-auto text-[10px] capitalize text-muted-foreground/70 flex items-center gap-1">
              {prompt.categoryRef?.icon && <span>{prompt.categoryRef.icon}</span>}
              {prompt.categoryRef?.name || prompt.category}
            </span>
          </div>
        </div>
      </motion.div>
    );
  }

  // ---------- Grid layout (default) ----------
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
      className={`group relative rounded-xl border border-border/50 bg-card overflow-hidden cursor-pointer shadow-sm ${shadowHover} hover:shadow-md transition-shadow`}
      onClick={() => onSelect(prompt)}
    >
      {renderThumbnail('aspect-video')}

      {/* Content */}
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm text-foreground truncate flex-1">{prompt.title}</h3>
          <div className="flex items-center gap-1 shrink-0">
            {/* Thumbnail source picker (#15) */}
            {((prompt.referenceImages?.length || 0) > 0 || (prompt.referenceVideos?.length || 0) > 0) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                    title="Thumbnail source"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                  </motion.button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-card border-border/50" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Use as thumbnail</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="flex items-center gap-2 cursor-pointer py-1.5"
                    disabled={(prompt.referenceVideos?.length || 0) === 0}
                    onClick={() => setThumbType('video')}
                  >
                    <VideoIcon className="w-3.5 h-3.5" />
                    <span className="text-sm flex-1">Reference video</span>
                    {(prompt.thumbnailType === 'video' || (prompt.thumbnailType === 'auto' && (prompt.referenceVideos?.length || 0) > 0)) && (
                      <Check className={`w-3 h-3 ${accentText}`} />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="flex items-center gap-2 cursor-pointer py-1.5"
                    disabled={(prompt.referenceImages?.length || 0) === 0}
                    onClick={() => setThumbType('image')}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span className="text-sm flex-1">Reference image</span>
                    {prompt.thumbnailType === 'image' && <Check className={`w-3 h-3 ${accentText}`} />}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="flex items-center gap-2 cursor-pointer py-1.5"
                    onClick={() => setThumbnail(prompt, 'auto', null)}
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span className="text-sm flex-1">Auto (video first)</span>
                    {prompt.thumbnailType === 'auto' && <Check className={`w-3 h-3 ${accentText}`} />}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                  title="Color label"
                >
                  {prompt.colorLabel === 'none' ? (
                    <span className="w-3 h-3 rounded-full border border-muted-foreground/40" />
                  ) : (
                    <span className={`w-3 h-3 rounded-full ${COLOR_DOT[prompt.colorLabel]}`} />
                  )}
                </motion.button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 bg-card border-border/50" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuLabel className="text-xs text-muted-foreground">Color Label</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {COLOR_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.value}
                    className="flex items-center gap-2 cursor-pointer py-1.5"
                    onClick={() => setColorLabel(prompt, opt.value)}
                  >
                    <span className={`w-3 h-3 rounded-full ${opt.dot}`} />
                    <span className="text-sm">{opt.label}</span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="flex items-center gap-2 cursor-pointer py-1.5"
                  onClick={() => setHidden(prompt, !prompt.isHidden)}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span className="text-sm">{prompt.isHidden ? 'Unhide' : 'Hide'} from All</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleCopy}
              className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
              title="Copy prompt text"
            >
              <Copy className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {prompt.promptText}
        </p>

        {prompt.tags && prompt.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {prompt.tags.slice(0, 3).map((tag) => (
              <Badge key={tag.id} variant="secondary" className={`text-[10px] h-5 px-1.5 ${tagBg}`}>
                {tag.name}
              </Badge>
            ))}
            {prompt.tags.length > 3 && (
              <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
                +{prompt.tags.length - 3}
              </Badge>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Camera className="w-3 h-3" />
            {prompt.referenceImages?.length || 0}
          </span>
          <span className="flex items-center gap-1">
            <Film className="w-3 h-3" />
            {prompt.referenceVideos?.length || 0}
          </span>
          {(prompt.generatedVideos?.length || 0) > 0 && (
            <span className={`flex items-center gap-1 ${accentText}`}>
              <VideoIcon className="w-3 h-3" />
              {prompt.generatedVideos.length}
            </span>
          )}
          <span className="ml-auto text-[10px] capitalize text-muted-foreground/70 flex items-center gap-1">
            {prompt.categoryRef?.icon && <span>{prompt.categoryRef.icon}</span>}
            {prompt.categoryRef?.name || prompt.category}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
