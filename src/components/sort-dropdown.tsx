'use client';

import { ArrowUpDown, Check, Star, Clock, ArrowDown, ArrowUp, Hash, Type, ImageIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import type { SortOption } from '@/lib/types';

const SORT_OPTIONS: { value: SortOption; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'newest', label: 'Newest First', icon: Clock },
  { value: 'oldest', label: 'Oldest First', icon: Clock },
  { value: 'recently-updated', label: 'Recently Updated', icon: Clock },
  { value: 'title-asc', label: 'Title A → Z', icon: Type },
  { value: 'title-desc', label: 'Title Z → A', icon: Type },
  { value: 'serial', label: 'Serial Number', icon: Hash },
  { value: 'most-refs', label: 'Most References', icon: ImageIcon },
];

export function SortDropdown() {
  const { sortBy, setSortBy, favoritesOnly, setFavoritesOnly } = usePromptStore();
  const { theme } = useTheme();

  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';

  const currentLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label || 'Sort';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="w-9 h-9 text-muted-foreground hover:text-foreground"
          title={`Sort: ${currentLabel}`}
        >
          <ArrowUpDown className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 bg-card border-border/50">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Sort By</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {SORT_OPTIONS.map((option) => {
          const Icon = option.icon;
          return (
            <DropdownMenuItem
              key={option.value}
              className="flex items-center gap-2 cursor-pointer py-1.5"
              onClick={() => setSortBy(option.value)}
            >
              <Icon className="w-3.5 h-3.5 text-muted-foreground" />
              <span className={`flex-1 text-sm ${sortBy === option.value ? `font-semibold ${accentText}` : ''}`}>
                {option.label}
              </span>
              {sortBy === option.value && <Check className={`w-3.5 h-3.5 ${accentText}`} />}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={favoritesOnly}
          onCheckedChange={(checked) => setFavoritesOnly(checked)}
          className="cursor-pointer"
        >
          <Star className={`w-3.5 h-3.5 mr-2 ${favoritesOnly ? accentText : 'text-muted-foreground'}`} />
          <span className={`text-sm ${favoritesOnly ? `font-semibold ${accentText}` : ''}`}>
            Favorites only
          </span>
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
