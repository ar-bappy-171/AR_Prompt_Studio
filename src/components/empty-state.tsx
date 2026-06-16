'use client';

import { motion } from 'framer-motion';
import { Film, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  onCreateClick: () => void;
}

export function EmptyState({ onCreateClick }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center py-20 px-4"
    >
      <div className="relative mb-8">
        <div className="w-32 h-32 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500/30 to-teal-500/30 flex items-center justify-center">
            <Film className="w-10 h-10 text-emerald-400" />
          </div>
        </div>
        <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
          <Plus className="w-4 h-4 text-emerald-400" />
        </div>
      </div>
      <h3 className="text-xl font-semibold text-foreground mb-2">No prompts yet</h3>
      <p className="text-muted-foreground text-sm text-center max-w-sm mb-6">
        Create your first video prompt to get started. Add reference images and videos to bring your creative vision to life.
      </p>
      <Button
        onClick={onCreateClick}
        className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2"
      >
        <Plus className="w-4 h-4" />
        Create Your First Prompt
      </Button>
    </motion.div>
  );
}
