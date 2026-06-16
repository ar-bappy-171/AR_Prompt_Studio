'use client';

import { motion } from 'framer-motion';
import { Camera, Film, Pencil, Play, Copy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/status-badge';
import { useTheme } from '@/lib/theme-provider';
import type { Prompt } from '@/lib/types';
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

export function PromptCard({ prompt, onEdit, onSelect, onGenerate }: PromptCardProps) {
  const { theme } = useTheme();
  const thumbnail = prompt.referenceImages?.[0]?.url;

  const accentBg = theme === 'dark' ? 'from-emerald-500/20 via-teal-500/10' : 'from-blue-500/20 via-blue-400/10';
  const accentIcon = theme === 'dark' ? 'text-emerald-500/40' : 'text-blue-500/40';
  const tagBg = theme === 'dark' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-blue-500/10 text-blue-600 border-blue-500/20';
  const playBtnBg = theme === 'dark' ? 'bg-emerald-500/80 hover:bg-emerald-500' : 'bg-blue-500/80 hover:bg-blue-500';
  const shadowHover = theme === 'dark' ? 'hover:shadow-emerald-500/5' : 'hover:shadow-blue-500/5';
  const serialBadge = theme === 'dark' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/15 text-blue-600';

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(prompt.promptText);
      toast.success('Prompt copied to clipboard!');
    } catch {
      toast.error('Failed to copy prompt');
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
      className="group relative rounded-xl border border-border/50 bg-card overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-shadow"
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

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-3">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onEdit(prompt); }}
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onGenerate(prompt); }}
            className={`w-10 h-10 rounded-full ${playBtnBg} flex items-center justify-center text-white transition-colors`}
          >
            <Play className="w-4 h-4" />
          </motion.button>
        </div>

        {/* Status badge */}
        <div className="absolute top-2 right-2">
          <StatusBadge status={prompt.status as Prompt['status']} />
        </div>

        {/* Serial number badge */}
        <div className="absolute top-2 left-2">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${serialBadge}`}>
            {formatSerialNumber(prompt.serialNumber)}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm text-foreground truncate flex-1">{prompt.title}</h3>
          {/* Copy button - always visible */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleCopy}
            className="shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            title="Copy prompt text"
          >
            <Copy className="w-3.5 h-3.5" />
          </motion.button>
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

        {/* Reference counts */}
        <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Camera className="w-3 h-3" />
            {prompt.referenceImages?.length || 0}
          </span>
          <span className="flex items-center gap-1">
            <Film className="w-3 h-3" />
            {prompt.referenceVideos?.length || 0}
          </span>
          <span className="ml-auto text-[10px] capitalize text-muted-foreground/70">
            {prompt.category}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
