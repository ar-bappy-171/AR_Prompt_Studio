'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Layers, ArrowUpDown, X } from 'lucide-react';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import type { CategoryFilter, SortOption } from '@/lib/types';

const CATEGORIES: { value: CategoryFilter; label: string; icon: string }[] = [
  { value: 'all', label: 'All', icon: '📦' },
  { value: 'cinematic', label: 'Cinematic', icon: '🎬' },
  { value: 'animation', label: 'Animation', icon: '✨' },
  { value: 'abstract', label: 'Abstract', icon: '🎨' },
  { value: 'nature', label: 'Nature', icon: '🌿' },
  { value: 'general', label: 'General', icon: '📝' },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'title-asc', label: 'Title A → Z' },
  { value: 'title-desc', label: 'Title Z → A' },
  { value: 'serial', label: 'Serial Number' },
  { value: 'most-refs', label: 'Most References' },
  { value: 'recently-updated', label: 'Recently Updated' },
];

export function AppSidebar() {
  const { categoryFilter, setCategoryFilter, sortBy, setSortBy, sidebarOpen, setSidebarOpen } = usePromptStore();
  const { theme } = useTheme();

  const accentClass = theme === 'dark'
    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
    : 'bg-blue-500/10 text-blue-600 border-blue-500/30';

  const hoverClass = theme === 'dark'
    ? 'hover:bg-emerald-500/10 hover:text-emerald-400'
    : 'hover:bg-blue-500/5 hover:text-blue-600';

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -220, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -220, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed md:relative z-50 md:z-0 top-0 md:top-auto left-0 h-full md:h-auto w-[220px] shrink-0 border-r border-border/50 bg-card/80 backdrop-blur-xl overflow-y-auto"
          >
            {/* Mobile close button */}
            <div className="flex md:hidden items-center justify-between p-3 border-b border-border/50">
              <span className="text-sm font-medium text-foreground">Filters</span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-6">
              {/* Categories */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <Layers className="w-3.5 h-3.5" />
                  Categories
                </div>
                <div className="space-y-0.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => {
                        setCategoryFilter(cat.value);
                        // Close sidebar on mobile after selection
                        if (window.innerWidth < 768) {
                          setSidebarOpen(false);
                        }
                      }}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all text-left ${
                        categoryFilter === cat.value
                          ? accentClass + ' border'
                          : `text-muted-foreground ${hoverClass} border border-transparent`
                      }`}
                    >
                      <span className="text-sm">{cat.icon}</span>
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-border/50" />

              {/* Sort By */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  Sort By
                </div>
                <div className="space-y-0.5">
                  {SORT_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setSortBy(option.value)}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all text-left ${
                        sortBy === option.value
                          ? accentClass + ' border'
                          : `text-muted-foreground ${hoverClass} border border-transparent`
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
