'use client';

import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTheme } from '@/lib/theme-provider';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  const { theme } = useTheme();

  const focusBorder = theme === 'dark'
    ? 'focus:border-emerald-500/50 focus:ring-emerald-500/20'
    : 'focus:border-blue-500/50 focus:ring-blue-500/20';

  return (
    <div className="relative w-full max-w-md">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
      <Input
        placeholder="Search prompts..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`pl-9 pr-9 bg-secondary/50 border-border/50 ${focusBorder} h-9`}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
