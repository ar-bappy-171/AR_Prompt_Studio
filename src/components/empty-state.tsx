'use client';

import { motion } from 'framer-motion';
import { Film, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/lib/theme-provider';

interface EmptyStateProps {
  onCreateClick: () => void;
}

export function EmptyState({ onCreateClick }: EmptyStateProps) {
  const { theme } = useTheme();

  const gradientFrom = theme === 'dark' ? 'from-emerald-500/20' : 'from-blue-500/15';
  const gradientTo = theme === 'dark' ? 'to-teal-500/20' : 'to-blue-400/15';
  const innerFrom = theme === 'dark' ? 'from-emerald-500/30' : 'from-blue-500/20';
  const innerTo = theme === 'dark' ? 'to-teal-500/30' : 'to-blue-400/20';
  const iconColor = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const plusBg = theme === 'dark' ? 'bg-emerald-500/20' : 'bg-blue-500/15';
  const plusIcon = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const btnClass = theme === 'dark'
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
    : 'bg-blue-600 hover:bg-blue-500 text-white';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center py-20 px-4"
    >
      <div className="relative mb-8">
        <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${gradientFrom} ${gradientTo} flex items-center justify-center`}>
          <div className={`w-24 h-24 rounded-full bg-gradient-to-br ${innerFrom} ${innerTo} flex items-center justify-center`}>
            <Film className={`w-10 h-10 ${iconColor}`} />
          </div>
        </div>
        <div className={`absolute -top-1 -right-1 w-8 h-8 rounded-full ${plusBg} flex items-center justify-center`}>
          <Plus className={`w-4 h-4 ${plusIcon}`} />
        </div>
      </div>
      <h3 className="text-xl font-semibold text-foreground mb-2">No prompts yet</h3>
      <p className="text-muted-foreground text-sm text-center max-w-sm mb-6">
        Create your first AR prompt to get started. Add reference images and videos to bring your creative vision to life.
      </p>
      <Button
        onClick={onCreateClick}
        className={`${btnClass} gap-2`}
      >
        <Plus className="w-4 h-4" />
        Create Your First Prompt
      </Button>
    </motion.div>
  );
}
