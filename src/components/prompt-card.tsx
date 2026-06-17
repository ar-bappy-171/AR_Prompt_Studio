'use client';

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
import type { Prompt, ColorLabel } from '@/lib/types';
import { toast } from 'sonner';

interface PromptCardProps {
  prompt: Prompt;
  onEdit: (prompt: Prompt) => void;
  onSelect: (prompt: Prompt) => void;
  onGenerate: (prompt: Prompt) => void;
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

export function PromptCard({ prompt, onEdit, onSelect, onGenerate }: PromptCardProps) {
  const { theme } = useTheme();
  const { toggleFavorite, setColorLabel, deletePrompt, fetchPrompts, setPlayingVideo } = usePromptStore();
  const thumbnail = prompt.referenceImages?.[0]?.url;

  const accentBg = theme === 'dark' ? 'from-emerald-500/20 via-teal-500/10' : 'from-blue-500/20 via-blue-400/10';
  const accentIcon = theme === 'dark' ? 'text-emerald-500/40' : 'text-blue-500/40';
  const tagBg = theme === 'dark' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20';
  const genBtnBg = theme === 'dark' ? 'bg-emerald-500/80 hover:bg-emerald-500' : 'bg-blue-500/80 hover:bg-blue-500';
  const shadowHover = theme === 'dark' ? 'hover:shadow-emerald-500/5' : 'hover:shadow-blue-500/5';
  const serialBadge = theme === 'dark' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/15 text-blue-600';
  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';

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
    // Prefer first reference video; fall back to first generated video
    const refVid = prompt.referenceVideos?.[0];
    const genVid = prompt.generatedVideos?.[0];
    if (refVid) {
      setPlayingVideo({
        url: refVid.url,
        fileName: refVid.fileName,
        kind: 'reference',
        platform: (refVid.platform as 'direct' | 'youtube' | 'vimeo') || 'direct',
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
      {/* Thumbnail */}
      <div className="relative aspect-video overflow-hidden">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={prompt.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${accentBg} to-secondary flex items-center justify-center`}>
            <Film className={`w-8 h-8 ${accentIcon}`} />
          </div>
        )}

        {/* Top overlay row: serial + favorite + color + status */}
        <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1 pointer-events-none">
          <div className="flex items-center gap-1 pointer-events-auto">
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${serialBadge} backdrop-blur-sm`}>
              {formatSerialNumber(prompt.serialNumber)}
            </span>
            {prompt.colorLabel !== 'none' && (
              <span className={`w-3 h-3 rounded-full ${COLOR_DOT[prompt.colorLabel]} ring-2 ring-card/50`} />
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
          {/* Play video */}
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
          {/* Edit */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onEdit(prompt); }}
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
            title="Edit prompt"
          >
            <Pencil className="w-4 h-4" />
          </motion.button>
          {/* Generate (new icon) */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onGenerate(prompt); }}
            className={`w-10 h-10 rounded-full ${genBtnBg} flex items-center justify-center text-white transition-colors`}
            title="Generate video"
          >
            <Sparkles className="w-4 h-4" />
          </motion.button>
          {/* Delete */}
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
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete();
                  }}
                  className="bg-destructive text-white hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm text-foreground truncate flex-1">{prompt.title}</h3>
          <div className="flex items-center gap-1 shrink-0">
            {/* Color label picker */}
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
            {/* Copy */}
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

        {/* Tags */}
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

        {/* Reference counts + category */}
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
