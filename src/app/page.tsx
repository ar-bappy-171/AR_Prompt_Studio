'use client';

import { useEffect, useMemo, useRef, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Film, Plus, Menu, Download, Upload, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SearchBar } from '@/components/search-bar';
import { PromptCard } from '@/components/prompt-card';
import { PromptDialog } from '@/components/prompt-dialog';
import { PromptDetail } from '@/components/prompt-detail';
import { GenerateDialog } from '@/components/generate-dialog';
import { AppSidebar } from '@/components/app-sidebar';
import { EmptyState } from '@/components/empty-state';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import type { Prompt } from '@/lib/types';
import { toast } from 'sonner';

export default function Home() {
  const {
    prompts,
    searchQuery,
    categoryFilter,
    isLoading,
    fetchPrompts,
    setSearchQuery,
    setCreateDialogOpen,
    setEditingPrompt,
    setSelectedPrompt,
    setDetailSheetOpen,
    setGenerateDialogOpen,
    toggleSidebar,
    sidebarOpen,
    exportData,
    importData,
  } = usePromptStore();

  const { theme, toggleTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchPrompts();
    // Open sidebar on desktop by default
    const isDesktop = window.innerWidth >= 768;
    if (isDesktop) {
      usePromptStore.setState({ sidebarOpen: true });
    }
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

  const handleExport = useCallback(async () => {
    try {
      await exportData();
      toast.success('Data exported successfully!');
    } catch {
      toast.error('Failed to export data');
    }
  }, [exportData]);

  const handleImport = useCallback(async () => {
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

    // Reset file input
    e.target.value = '';
  }, [importData]);

  const logoGradient = theme === 'dark'
    ? 'from-emerald-500 to-teal-500'
    : 'from-blue-500 to-blue-600';

  const btnPrimaryClass = theme === 'dark'
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
    : 'bg-blue-600 hover:bg-blue-500 text-white';

  const footerAccent = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="flex items-center justify-between h-14 px-4 gap-2 sm:gap-4">
          {/* Left: Hamburger + Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="w-9 h-9 text-muted-foreground hover:text-foreground"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${logoGradient} flex items-center justify-center`}>
                <Film className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-sm font-bold text-foreground hidden sm:block">
                AR Prompt Studio
              </h1>
            </div>
          </div>

          {/* Center: Search */}
          <div className="flex-1 max-w-md">
            <SearchBar value={searchQuery} onChange={setSearchQuery} />
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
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
              <span className="hidden sm:inline">New Prompt</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Body: Sidebar + Main Content */}
      <div className="flex-1 flex">
        {/* Sidebar */}
        <AppSidebar />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 lg:p-8">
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
          </div>

          {/* Footer */}
          <footer className="border-t border-border/50 bg-background/80 backdrop-blur-xl mt-auto">
            <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-center">
              <p className="text-xs text-muted-foreground">
                Built with <span className={`${footerAccent} font-medium`}>Z.ai</span>
              </p>
            </div>
          </footer>
        </main>
      </div>

      {/* Dialogs & Sheets */}
      <PromptDialog />
      <PromptDetail />
      <GenerateDialog />
    </div>
  );
}
