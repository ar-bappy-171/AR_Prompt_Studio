'use client';

import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Film, Plus, Download, Upload, Moon, Sun, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { PromptCard } from '@/components/prompt-card';
import { PromptDialog } from '@/components/prompt-dialog';
import { PromptDetail } from '@/components/prompt-detail';
import { GenerateDialog } from '@/components/generate-dialog';
import { CategoryDropdown } from '@/components/category-dropdown';
import { SortDropdown } from '@/components/sort-dropdown';
import { VideoPlayerModal } from '@/components/video-player-modal';
import { MobileBottomBar } from '@/components/mobile-bottom-bar';
import { EmptyState } from '@/components/empty-state';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import type { Prompt } from '@/lib/types';
import { toast } from 'sonner';

export default function Home() {
  const {
    prompts,
    categories,
    searchQuery,
    categoryFilter,
    isLoading,
    fetchPrompts,
    fetchCategories,
    setSearchQuery,
    setCreateDialogOpen,
    setEditingPrompt,
    setSelectedPrompt,
    setDetailSheetOpen,
    setGenerateDialogOpen,
    exportData,
    importData,
  } = usePromptStore();

  const { theme, toggleTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    fetchPrompts();
    fetchCategories();
  }, [fetchPrompts, fetchCategories]);

  const filteredPrompts = useMemo(() => {
    let result = prompts;

    // Category filter (by categoryId or fallback to category string)
    if (categoryFilter !== 'all') {
      result = result.filter(
        (p) => p.categoryId === categoryFilter || p.categoryRef?.id === categoryFilter
      );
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

  const handleExport = useCallback(async () => {
    try {
      await exportData();
      toast.success('Data exported successfully!');
    } catch {
      toast.error('Failed to export data');
    }
  }, [exportData]);

  const handleImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.prompts || !Array.isArray(data.prompts)) {
        toast.error('Invalid import file format');
        return;
      }

      const success = await importData(data);
      if (success) {
        toast.success(`Successfully imported ${data.prompts.length} prompts!`);
      } else {
        toast.error('Failed to import data');
      }
    } catch {
      toast.error('Failed to read import file');
    }

    e.target.value = '';
  }, [importData]);

  const logoGradient =
    theme === 'dark' ? 'from-emerald-500 to-teal-500' : 'from-blue-500 to-blue-600';
  const btnPrimaryClass =
    theme === 'dark'
      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
      : 'bg-blue-600 hover:bg-blue-500 text-white';
  const footerAccent = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';

  // Current category display name + count (for mobile top bar)
  const currentCategory =
    categoryFilter === 'all'
      ? null
      : categories.find((c) => c.id === categoryFilter);
  const currentCategoryName = currentCategory
    ? `${currentCategory.icon} ${currentCategory.name}`
    : 'All Prompts';
  const currentCount = filteredPrompts.length;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header (desktop: full bar; mobile: simplified) */}
      <header className="sticky top-0 z-40 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="flex items-center justify-between h-14 px-4 gap-2 sm:gap-4">
          {/* Left: Logo + App Name */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-lg bg-gradient-to-br ${logoGradient} flex items-center justify-center`}
              >
                <Film className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-sm font-bold text-foreground">
                AR Prompt Studio
              </h1>
            </div>
          </div>

          {/* Center: Category Dropdown (desktop) */}
          <div className="hidden md:flex flex-1 items-center justify-center gap-3">
            <CategoryDropdown />
          </div>

          {/* Mobile: current category name + count (replaces center content) */}
          <div className="flex md:hidden flex-1 flex-col items-center justify-center min-w-0 px-2">
            <span className="text-sm font-semibold text-foreground truncate max-w-full">
              {currentCategoryName}
            </span>
            <span className={`text-[11px] ${accentText} font-medium`}>
              {currentCount} {currentCount === 1 ? 'prompt' : 'prompts'}
            </span>
          </div>

          {/* Right: Actions (desktop) */}
          <div className="hidden md:flex items-center gap-1 shrink-0">
            {/* Search */}
            <div className="w-48 lg:w-64">
              <Input
                placeholder="Search prompts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 bg-secondary/50 border-border/50"
              />
            </div>

            {/* Sort icon */}
            <SortDropdown />

            {/* Export */}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleExport}
              className="w-9 h-9 text-muted-foreground hover:text-foreground"
              title="Export data"
            >
              <Download className="w-4 h-4" />
            </Button>

            {/* Import */}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleImport}
              className="w-9 h-9 text-muted-foreground hover:text-foreground"
              title="Import data"
            >
              <Upload className="w-4 h-4" />
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="w-9 h-9 text-muted-foreground hover:text-foreground"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>

            {/* New Prompt */}
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className={`${btnPrimaryClass} gap-2`}
            >
              <Plus className="w-4 h-4" />
              <span>New Prompt</span>
            </Button>
          </div>

          {/* Mobile: only New Prompt button (rest in bottom bar) */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className="w-9 h-9 text-muted-foreground hover:text-foreground"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="w-9 h-9 text-muted-foreground hover:text-foreground"
              title={theme === 'dark' ? 'Light' : 'Dark'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* Mobile: expandable search row */}
        <AnimatePresence>
          {mobileSearchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden border-t border-border/50"
            >
              <div className="p-3">
                <Input
                  autoFocus
                  placeholder="Search prompts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 bg-secondary/50 border-border/50"
                />
                {/* Mobile category dropdown + sort inline */}
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1">
                    <CategoryDropdown />
                  </div>
                  <SortDropdown />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleExport}
                    className="w-9 h-9 text-muted-foreground hover:text-foreground shrink-0"
                    title="Export"
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleImport}
                    className="w-9 h-9 text-muted-foreground hover:text-foreground shrink-0"
                    title="Import"
                  >
                    <Upload className="w-4 h-4" />
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
        <div className="p-4 sm:p-6 lg:p-8">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-border/50 bg-card overflow-hidden"
                >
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
        </div>

        {/* Footer */}
        <footer className="border-t border-border/50 bg-background/80 backdrop-blur-xl">
          <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-center">
            <p className="text-xs text-muted-foreground">
              Built with <span className={`${footerAccent} font-medium`}>Z.ai</span> · AR Prompt Studio
            </p>
          </div>
        </footer>
      </main>

      {/* Mobile floating bottom bar */}
      <MobileBottomBar
        onNewPrompt={() => setCreateDialogOpen(true)}
        onToggleSearch={() => setMobileSearchOpen((v) => !v)}
      />

      {/* Dialogs & Sheets */}
      <PromptDialog />
      <PromptDetail />
      <GenerateDialog />
      <VideoPlayerModal />
    </div>
  );
}
