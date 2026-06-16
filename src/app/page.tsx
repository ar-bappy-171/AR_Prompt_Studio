'use client';

import { useEffect, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Film, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SearchBar } from '@/components/search-bar';
import { PromptCard } from '@/components/prompt-card';
import { PromptDialog } from '@/components/prompt-dialog';
import { PromptDetail } from '@/components/prompt-detail';
import { GenerateDialog } from '@/components/generate-dialog';
import { EmptyState } from '@/components/empty-state';
import { usePromptStore } from '@/lib/store';
import type { CategoryFilter, Prompt } from '@/lib/types';

const CATEGORIES: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'animation', label: 'Animation' },
  { value: 'abstract', label: 'Abstract' },
  { value: 'nature', label: 'Nature' },
  { value: 'general', label: 'General' },
];

export default function Home() {
  const {
    prompts,
    searchQuery,
    categoryFilter,
    isLoading,
    fetchPrompts,
    setSearchQuery,
    setCategoryFilter,
    setCreateDialogOpen,
    setEditingPrompt,
    setSelectedPrompt,
    setDetailSheetOpen,
    setGenerateDialogOpen,
  } = usePromptStore();

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  const filteredPrompts = useMemo(() => {
    let result = prompts;

    // Category filter
    if (categoryFilter !== 'all') {
      result = result.filter((p) => p.category === categoryFilter);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.promptText.toLowerCase().includes(query) ||
          p.tags?.some((t) => t.name.toLowerCase().includes(query))
      );
    }

    return result;
  }, [prompts, categoryFilter, searchQuery]);

  const handleSelect = (prompt: Prompt) => {
    setSelectedPrompt(prompt);
    setDetailSheetOpen(true);
  };

  const handleEdit = (prompt: Prompt) => {
    setEditingPrompt(prompt);
  };

  const handleGenerate = (prompt: Prompt) => {
    setSelectedPrompt(prompt);
    setGenerateDialogOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">
            {/* Logo */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                <Film className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-sm font-bold text-foreground hidden sm:block">
                Video Prompt Studio
              </h1>
            </div>

            {/* Search */}
            <div className="flex-1 max-w-md">
              <SearchBar value={searchQuery} onChange={setSearchQuery} />
            </div>

            {/* New Prompt Button */}
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Prompt</span>
            </Button>
          </div>

          {/* Category Tabs */}
          <div className="flex gap-1 pb-2 overflow-x-auto scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategoryFilter(cat.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === cat.value
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50 border border-transparent'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border/50 bg-card overflow-hidden">
                <Skeleton className="aspect-video w-full" />
                <div className="p-4 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPrompts.length === 0 ? (
          <EmptyState onCreateClick={() => setCreateDialogOpen(true)} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredPrompts.map((prompt) => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onEdit={handleEdit}
                  onSelect={handleSelect}
                  onGenerate={handleGenerate}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-center">
          <p className="text-xs text-muted-foreground">
            Built with <span className="text-emerald-400 font-medium">Z.ai</span>
          </p>
        </div>
      </footer>

      {/* Dialogs & Sheets */}
      <PromptDialog />
      <PromptDetail />
      <GenerateDialog />
    </div>
  );
}
