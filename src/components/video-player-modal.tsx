'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, Film, Video } from 'lucide-react';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';

export function VideoPlayerModal() {
  const { playingVideo, setPlayingVideo } = usePromptStore();
  const { theme } = useTheme();

  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const badgeBg =
    theme === 'dark'
      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
      : 'bg-blue-500/15 text-blue-600 border-blue-500/30';

  return (
    <AnimatePresence>
      {playingVideo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          onClick={() => setPlayingVideo(null)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-3xl rounded-2xl border border-border/50 bg-card shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
              <div className="flex items-center gap-2 min-w-0">
                {playingVideo.kind === 'reference' ? (
                  <Video className={`w-4 h-4 shrink-0 ${accentText}`} />
                ) : (
                  <Film className={`w-4 h-4 shrink-0 ${accentText}`} />
                )}
                <span className="text-sm font-medium text-foreground truncate">
                  {playingVideo.fileName}
                </span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-md border ${badgeBg} shrink-0 capitalize`}>
                  {playingVideo.kind}
                </span>
              </div>
              <button
                onClick={() => setPlayingVideo(null)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors shrink-0"
                aria-label="Close video"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Video player */}
            <div className="bg-black">
              <video
                src={playingVideo.url}
                controls
                autoPlay
                className="w-full max-h-[70vh]"
                preload="metadata"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
