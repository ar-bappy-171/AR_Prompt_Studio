'use client';

import { useState, useMemo } from 'react';
import { ChevronDown, Plus, Trash2, Check, Layers } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import type { Category } from '@/lib/types';
import { toast } from 'sonner';

const EMOJI_CHOICES = ['📂', '🎬', '✨', '🎨', '🌿', '📝', '🐌', '🚀', '🔥', '💧', '🌟', '🎭', '🎪', '🎯', '💎', '🌙'];

interface CategoryDropdownProps {
  /**
   * 'default'  -> full trigger with Layers icon + count badge (used on desktop header & inline panels)
   * 'compact'  -> minimal trigger showing only icon + name + count + chevron (used in mobile header)
   */
  variant?: 'default' | 'compact';
}

export function CategoryDropdown({ variant = 'default' }: CategoryDropdownProps) {
  const {
    categories,
    categoryFilter,
    setCategoryFilter,
    prompts,
    createCategory,
    deleteCategory,
  } = usePromptStore();
  const { theme } = useTheme();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('📂');
  const [newParentId, setNewParentId] = useState<string>('none');

  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const accentBg = theme === 'dark' ? 'bg-emerald-500/15' : 'bg-blue-500/15';

  // Build category tree
  const tree = useMemo(() => {
    const byId = new Map<string, Category & { children: Category[] }>();
    categories.forEach((c) => byId.set(c.id, { ...c, children: [] }));
    const roots: (Category & { children: Category[] })[] = [];
    byId.forEach((node) => {
      if (node.parentId && byId.has(node.parentId)) {
        byId.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });
    return roots;
  }, [categories]);

  const countPromptsForCategory = (catId: string): number => {
    // Count prompts whose categoryId === catId OR whose categoryRef.id === catId
    return prompts.filter((p) => p.categoryId === catId).length;
  };

  const totalCount = prompts.length;
  const currentLabel =
    categoryFilter === 'all'
      ? 'All Prompts'
      : categories.find((c) => c.id === categoryFilter)?.name || 'All Prompts';
  const currentIcon =
    categoryFilter === 'all'
      ? '📦'
      : categories.find((c) => c.id === categoryFilter)?.icon || '📦';

  const handleCreate = async () => {
    if (!newName.trim()) {
      toast.error('Category name is required');
      return;
    }
    const parent = newParentId === 'none' ? null : newParentId;
    const result = await createCategory({
      name: newName.trim(),
      icon: newIcon,
      parentId: parent,
    });
    if (result) {
      toast.success('Category created');
      setNewName('');
      setNewIcon('📂');
      setNewParentId('none');
      setIsCreateOpen(false);
      setMenuOpen(false);
    } else {
      toast.error('Failed to create category (name may already exist)');
    }
  };

  const handleDelete = async (cat: Category) => {
    const success = await deleteCategory(cat.id);
    if (success) {
      toast.success(`Deleted "${cat.name}"`);
      if (categoryFilter === cat.id) {
        setCategoryFilter('all');
      }
    } else {
      toast.error('Failed to delete category');
    }
  };

  const renderCategoryItem = (cat: Category & { children: Category[] }, depth = 0) => {
    const count = countPromptsForCategory(cat.id);
    const isActive = categoryFilter === cat.id;
    return (
      <div key={cat.id}>
        <DropdownMenuItem
          className="flex items-center gap-2 cursor-pointer py-1.5"
          onClick={() => setCategoryFilter(cat.id)}
        >
          <span className="text-sm" style={{ marginLeft: depth * 12 }}>
            {cat.icon}
          </span>
          <span className={`flex-1 text-sm truncate ${isActive ? `font-semibold ${accentText}` : ''}`}>
            {cat.name}
          </span>
          <span className="text-[10px] text-muted-foreground">{count}</span>
          {isActive && <Check className={`w-3 h-3 ${accentText}`} />}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                onClick={(e) => e.stopPropagation()}
                className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors"
                title={`Delete ${cat.name}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card border-border/50" onClick={(e) => e.stopPropagation()}>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete category</AlertDialogTitle>
                <AlertDialogDescription>
                  Delete &quot;{cat.name}&quot;? Subcategories will also be removed. Prompts in this category will become uncategorized but won&apos;t be deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={(e) => e.stopPropagation()}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(cat);
                  }}
                  className="bg-destructive text-white hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DropdownMenuItem>
        {cat.children.length > 0 &&
          cat.children.map((child) => renderCategoryItem(child, depth + 1))}
      </div>
    );
  };

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          {variant === 'compact' ? (
            <button
              type="button"
              className="flex flex-col items-center justify-center gap-0.5 max-w-full px-2 h-9 rounded-md hover:bg-secondary/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              aria-label={`Change category. Current: ${currentLabel}`}
            >
              <span className="flex items-center gap-1 min-w-0 max-w-full">
                <span className="text-sm leading-none">{currentIcon}</span>
                <span className={`text-sm font-semibold truncate max-w-[120px] ${accentText}`}>
                  {currentLabel}
                </span>
                <ChevronDown className="w-3 h-3 text-muted-foreground shrink-0" />
              </span>
              <span className="text-[11px] text-muted-foreground leading-none">
                {categoryFilter === 'all' ? totalCount : countPromptsForCategory(categoryFilter)}{' '}
                {categoryFilter === 'all' ? 'total' : 'prompts'}
              </span>
            </button>
          ) : (
            <Button
              variant="ghost"
              className="h-9 px-3 gap-2 text-sm font-medium hover:bg-secondary/80"
            >
              <Layers className={`w-4 h-4 ${accentText}`} />
              <span className="hidden sm:inline">{currentIcon}</span>
              <span className="max-w-[120px] truncate">{currentLabel}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${accentBg} ${accentText} font-semibold`}>
                {categoryFilter === 'all' ? totalCount : countPromptsForCategory(categoryFilter)}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={variant === 'compact' ? 'center' : 'start'}
          className="w-64 max-h-[400px] overflow-y-auto bg-card border-border/50"
        >
          <DropdownMenuLabel className="text-xs text-muted-foreground">Categories</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="flex items-center gap-2 cursor-pointer py-1.5"
            onClick={() => setCategoryFilter('all')}
          >
            <span className="text-sm">📦</span>
            <span className={`flex-1 text-sm ${categoryFilter === 'all' ? `font-semibold ${accentText}` : ''}`}>
              All Prompts
            </span>
            <span className="text-[10px] text-muted-foreground">{totalCount}</span>
            {categoryFilter === 'all' && <Check className={`w-3 h-3 ${accentText}`} />}
          </DropdownMenuItem>
          {tree.map((cat) => renderCategoryItem(cat))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="flex items-center gap-2 cursor-pointer py-1.5"
            onSelect={(e) => {
              // Prevent the menu's default auto-close so its focus-return /
              // unmount can't race with the Dialog's mount + focus-trap
              // (a known Radix issue that intermittently prevents the dialog
              // from opening in real browsers).
              e.preventDefault();
              setMenuOpen(false);
              // Defer the dialog open to the next frame so the menu has
              // fully unmounted before the dialog mounts.
              requestAnimationFrame(() => setIsCreateOpen(true));
            }}
          >
            <Plus className={`w-3.5 h-3.5 ${accentText}`} />
            <span className="text-sm">New Category</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Create category dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md bg-card border-border/50">
          <DialogHeader>
            <DialogTitle>Create New Category</DialogTitle>
            <DialogDescription>
              Add a new category or subcategory to organize your prompts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Name</label>
              <Input
                placeholder="e.g. Horror, Client Work..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="bg-secondary/50 border-border/50"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreate();
                }}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Icon</label>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 rounded-md border border-border/50 bg-secondary/20">
                {EMOJI_CHOICES.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => setNewIcon(emoji)}
                    className={`w-8 h-8 rounded-md flex items-center justify-center text-lg transition-all ${
                      newIcon === emoji
                        ? `${accentBg} ring-2 ring-${theme === 'dark' ? 'emerald' : 'blue'}-500/40`
                        : 'hover:bg-secondary/80'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Parent (optional)</label>
              <Select value={newParentId} onValueChange={setNewParentId}>
                <SelectTrigger className="w-full bg-secondary/50 border-border/50">
                  <SelectValue placeholder="None (top-level)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (top-level)</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.icon} {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsCreateOpen(false)} className="text-muted-foreground">
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              className={theme === 'dark' ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white'}
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
