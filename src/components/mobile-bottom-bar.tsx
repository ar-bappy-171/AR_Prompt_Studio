'use client';

import { Plus, Search, Star, Download, Upload, Sun, Moon, SlidersHorizontal } from 'lucide-react';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import { SortDropdown } from './sort-dropdown';
import { toast } from 'sonner';
import { useRef, useCallback } from 'react';

interface MobileBottomBarProps {
  onNewPrompt: () => void;
  onToggleSearch: () => void;
}

export function MobileBottomBar({ onNewPrompt, onToggleSearch }: MobileBottomBarProps) {
  const { favoritesOnly, setFavoritesOnly, exportData, importData } = usePromptStore();
  const { theme, toggleTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const accentBg = theme === 'dark' ? 'bg-emerald-500/15' : 'bg-blue-500/15';

  const handleExport = useCallback(async () => {
    try {
      await exportData();
      toast.success('Data exported!');
    } catch {
      toast.error('Export failed');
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
        toast.error('Invalid file format');
        return;
      }
      const ok = await importData(data);
      if (ok) toast.success(`Imported ${data.prompts.length} prompts`);
      else toast.error('Import failed');
    } catch {
      toast.error('Failed to read file');
    }
    e.target.value = '';
  }, [importData]);

  const btnBase =
    'flex flex-col items-center justify-center gap-0.5 min-w-[52px] h-full text-[10px] font-medium transition-colors';

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        className="hidden"
      />
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-border/50 bg-card/95 backdrop-blur-xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Mobile actions"
      >
        <div className="flex items-stretch h-full px-1">
          <button
            onClick={onNewPrompt}
            className={`${btnBase} ${accentText}`}
            aria-label="New prompt"
          >
            <div className={`w-9 h-9 rounded-full ${theme === 'dark' ? 'bg-emerald-600' : 'bg-blue-600'} text-white flex items-center justify-center`}>
              <Plus className="w-5 h-5" />
            </div>
            <span>New</span>
          </button>

          <button
            onClick={onToggleSearch}
            className={btnBase + ' text-muted-foreground hover:text-foreground'}
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
            <span>Search</span>
          </button>

          <div className={btnBase + ' text-muted-foreground hover:text-foreground'}>
            <SortDropdown />
            <span>Sort</span>
          </div>

          <button
            onClick={() => setFavoritesOnly(!favoritesOnly)}
            className={btnBase + ' ' + (favoritesOnly ? accentText : 'text-muted-foreground hover:text-foreground')}
            aria-label="Toggle favorites filter"
          >
            <Star className={`w-5 h-5 ${favoritesOnly ? 'fill-current' : ''}`} />
            <span>Starred</span>
          </button>

          <button
            onClick={handleExport}
            className={btnBase + ' text-muted-foreground hover:text-foreground'}
            aria-label="Export"
          >
            <Download className="w-5 h-5" />
            <span>Export</span>
          </button>

          <button
            onClick={handleImport}
            className={btnBase + ' text-muted-foreground hover:text-foreground'}
            aria-label="Import"
          >
            <Upload className="w-5 h-5" />
            <span>Import</span>
          </button>

          <button
            onClick={toggleTheme}
            className={btnBase + ' text-muted-foreground hover:text-foreground'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
