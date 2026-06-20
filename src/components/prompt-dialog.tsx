'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Loader2, Hash, Star, EyeOff, Sparkles, Wand2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MediaUpload } from '@/components/media-upload';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import type { Prompt, CreatePromptData, ColorLabel } from '@/lib/types';
import { toast } from 'sonner';

const STYLES = [
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'anime', label: 'Anime' },
  { value: 'realistic', label: 'Realistic' },
  { value: 'abstract', label: 'Abstract' },
  { value: 'watercolor', label: 'Watercolor' },
  { value: '3d-render', label: '3D Render' },
];

const COLOR_OPTIONS: { value: ColorLabel; label: string; dot: string }[] = [
  { value: 'none', label: 'None', dot: 'bg-muted-foreground/40' },
  { value: 'red', label: 'Red', dot: 'bg-red-500' },
  { value: 'green', label: 'Green', dot: 'bg-green-500' },
  { value: 'yellow', label: 'Yellow', dot: 'bg-yellow-500' },
  { value: 'blue', label: 'Blue', dot: 'bg-blue-500' },
  { value: 'purple', label: 'Purple', dot: 'bg-purple-500' },
];

interface FormState {
  title: string;
  promptText: string;
  negativePrompt: string;
  style: string;
  categoryId: string;
  serialNumber: string;
  isFavorite: boolean;
  colorLabel: ColorLabel;
  isHidden: boolean;
  tags: string[];
}

export function PromptDialog() {
  const {
    isCreateDialogOpen,
    setCreateDialogOpen,
    editingPrompt,
    setEditingPrompt,
    createPrompt,
    updatePrompt,
    deleteReferenceImage,
    deleteReferenceVideo,
    refreshPrompt,
    categories,
  } = usePromptStore();
  const { theme } = useTheme();

  const [form, setForm] = useState<FormState>({
    title: '',
    promptText: '',
    negativePrompt: '',
    style: '',
    categoryId: 'none',
    serialNumber: '',
    isFavorite: false,
    colorLabel: 'none',
    isHidden: false,
    tags: [],
  });
  const [tagInput, setTagInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSuggestingNegative, setIsSuggestingNegative] = useState(false);
  const [pendingClose, setPendingClose] = useState<null | 'cancel' | 'outside'>(null);

  // Track the form state at the moment the dialog opened (for unsaved-changes detection)
  const initialFormRef = useRef<string>('');

  const isEditing = !!editingPrompt;

  const accentBtnClass = theme === 'dark'
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
    : 'bg-blue-600 hover:bg-blue-500 text-white';

  const accentOutlineClass = theme === 'dark'
    ? 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
    : 'border-blue-500/30 text-blue-600 hover:bg-blue-500/10';

  const tagClass = theme === 'dark'
    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
    : 'bg-blue-500/10 text-blue-600 border-blue-500/20 hover:bg-blue-500/20';

  const tagXClass = theme === 'dark' ? 'text-emerald-400/60' : 'text-blue-600/60';
  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-600';

  useEffect(() => {
    if (editingPrompt) {
      const next: FormState = {
        title: editingPrompt.title,
        promptText: editingPrompt.promptText,
        negativePrompt: editingPrompt.negativePrompt || '',
        style: editingPrompt.style || '',
        categoryId: editingPrompt.categoryId || 'none',
        serialNumber: editingPrompt.serialNumber ? String(editingPrompt.serialNumber) : '',
        isFavorite: editingPrompt.isFavorite || false,
        colorLabel: editingPrompt.colorLabel || 'none',
        isHidden: editingPrompt.isHidden || false,
        tags: editingPrompt.tags?.map((t) => t.name) || [],
      };
      setForm(next);
      initialFormRef.current = JSON.stringify(next);
    } else {
      const empty: FormState = {
        title: '',
        promptText: '',
        negativePrompt: '',
        style: '',
        categoryId: 'none',
        serialNumber: '',
        isFavorite: false,
        colorLabel: 'none',
        isHidden: false,
        tags: [],
      };
      setForm(empty);
      setTagInput('');
      initialFormRef.current = JSON.stringify(empty);
    }
  }, [editingPrompt]);

  const resetForm = () => {
    const empty: FormState = {
      title: '',
      promptText: '',
      negativePrompt: '',
      style: '',
      categoryId: 'none',
      serialNumber: '',
      isFavorite: false,
      colorLabel: 'none',
      isHidden: false,
      tags: [],
    };
    setForm(empty);
    setTagInput('');
    initialFormRef.current = JSON.stringify(empty);
  };

  // ---- Unsaved-changes detection (#22) ----
  const isDirty = useMemo(() => {
    return JSON.stringify(form) !== initialFormRef.current;
  }, [form]);

  const handleClose = useCallback(() => {
    setCreateDialogOpen(false);
    setEditingPrompt(null);
    resetForm();
  }, [setCreateDialogOpen, setEditingPrompt]);

  // Intercept close attempts when there are unsaved changes
  const attemptClose = useCallback((source: 'cancel' | 'outside') => {
    if (!isDirty) {
      handleClose();
      return;
    }
    setPendingClose(source);
  }, [isDirty, handleClose]);

  const confirmDiscard = useCallback(() => {
    setPendingClose(null);
    handleClose();
  }, [handleClose]);

  const handleAddTag = useCallback(() => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !form.tags.includes(tag)) {
      setForm((f) => ({ ...f, tags: [...f.tags, tag] }));
    }
    setTagInput('');
  }, [tagInput, form.tags]);

  const handleRemoveTag = useCallback((tag: string) => {
    setForm((f) => ({ ...f, tags: f.tags.filter((t) => t !== tag) }));
  }, []);

  // ---- Negative-prompt suggestions (#13) ----
  const handleSuggestNegative = useCallback(async () => {
    if (!form.promptText.trim()) {
      toast.error('Write a prompt first, then generate negative terms');
      return;
    }
    setIsSuggestingNegative(true);
    try {
      const categoryName = form.categoryId && form.categoryId !== 'none'
        ? categories.find((c) => c.id === form.categoryId)?.name
        : undefined;
      const res = await fetch('/api/prompts/suggest-negative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptText: form.promptText,
          style: form.style || undefined,
          category: categoryName,
        }),
      });
      if (!res.ok) throw new Error('Failed to fetch suggestions');
      const data = await res.json();
      const suggestions: string[] = Array.isArray(data?.suggestions) ? data.suggestions : [];
      if (suggestions.length === 0) {
        toast.error('No suggestions returned');
        return;
      }

      // Merge with any existing negative terms (comma-separated), dedupe, trim
      const existing = form.negativePrompt
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const merged: string[] = [];
      const seen = new Set<string>();
      for (const t of [...existing, ...suggestions]) {
        const key = t.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(t);
        }
      }
      setForm((f) => ({ ...f, negativePrompt: merged.join(', ') }));
      toast.success(`Added ${suggestions.length} negative terms`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate suggestions');
    } finally {
      setIsSuggestingNegative(false);
    }
  }, [form.promptText, form.negativePrompt, form.style, form.categoryId, categories]);

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!form.promptText.trim()) {
      toast.error('Prompt text is required');
      return;
    }

    setIsSaving(true);
    try {
      const resolvedCategoryId = form.categoryId === 'none' ? null : form.categoryId;
      const resolvedCategoryName = resolvedCategoryId
        ? categories.find((c) => c.id === resolvedCategoryId)?.name
        : undefined;
      const data: CreatePromptData = {
        title: form.title.trim(),
        promptText: form.promptText.trim(),
        negativePrompt: form.negativePrompt.trim() || undefined,
        style: form.style || undefined,
        category: resolvedCategoryName,
        categoryId: resolvedCategoryId,
        serialNumber: form.serialNumber ? parseInt(form.serialNumber, 10) || undefined : undefined,
        isFavorite: form.isFavorite,
        colorLabel: form.colorLabel,
        isHidden: form.isHidden,
        tags: form.tags.length > 0 ? form.tags : undefined,
      };

      let result: Prompt | null;
      if (isEditing && editingPrompt) {
        result = await updatePrompt(editingPrompt.id, data);
      } else {
        result = await createPrompt(data);
      }

      if (result) {
        toast.success(isEditing ? 'Prompt updated' : 'Prompt created');
        handleClose();
      } else {
        toast.error(isEditing ? 'Failed to update prompt' : 'Failed to create prompt');
      }
    } catch (err) {
      console.error('handleSave error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  return (
    <>
      <Dialog
        open={isCreateDialogOpen}
        onOpenChange={(open) => { if (!open) attemptClose('outside'); }}
      >
        <DialogContent
          className="sm:max-w-2xl max-h-[85vh] overflow-y-auto bg-card border-border/50"
          onInteractOutside={(e) => { e.preventDefault(); attemptClose('outside'); }}
          onPointerDownOutside={(e) => { e.preventDefault(); attemptClose('outside'); }}
          onEscapeKeyDown={(e) => { e.preventDefault(); attemptClose('cancel'); }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isEditing ? 'Edit Prompt' : 'Create New Prompt'}
              {isDirty && (
                <span className="text-[10px] font-normal px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 border border-amber-500/30">
                  Unsaved changes
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              {isEditing ? 'Update your AR generation prompt.' : 'Define your AR generation prompt with reference materials.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* Serial Number & Title */}
            <div className="grid grid-cols-[100px_1fr] gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="serialNumber" className="flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5" />
                  Serial #
                </Label>
                <Input
                  id="serialNumber"
                  placeholder="Auto"
                  value={form.serialNumber}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setForm((f) => ({ ...f, serialNumber: val }));
                  }}
                  className="bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Enter prompt title..."
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="bg-secondary/50 border-border/50"
                />
              </div>
            </div>

            {/* Prompt Text */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="promptText">Prompt Text</Label>
                <span className="text-xs text-muted-foreground">{form.promptText.length} chars</span>
              </div>
              <Textarea
                id="promptText"
                placeholder="Describe the AR experience you want to generate..."
                value={form.promptText}
                onChange={(e) => setForm((f) => ({ ...f, promptText: e.target.value }))}
                rows={5}
                className="bg-secondary/50 border-border/50 resize-none"
              />
            </div>

            {/* Negative Prompt + AI suggest (#13) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="negativePrompt">Negative Prompt</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleSuggestNegative}
                  disabled={isSuggestingNegative || !form.promptText.trim()}
                  className={`h-7 gap-1.5 text-xs ${accentOutlineClass}`}
                  title="AI-suggest things to avoid based on your prompt"
                >
                  {isSuggestingNegative ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Wand2 className="w-3 h-3" />
                  )}
                  Suggest negative
                </Button>
              </div>
              <Textarea
                id="negativePrompt"
                placeholder="What to avoid in the generation... (comma-separated)"
                value={form.negativePrompt}
                onChange={(e) => setForm((f) => ({ ...f, negativePrompt: e.target.value }))}
                rows={2}
                className="bg-secondary/50 border-border/50 resize-none"
              />
              <p className="text-[10px] text-muted-foreground/70">
                Tip: click <Sparkles className="inline w-2.5 h-2.5 -mt-0.5" /> Suggest negative to let AI propose things to avoid.
              </p>
            </div>

            {/* Style & Category */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Style</Label>
                <Select value={form.style} onValueChange={(v) => setForm((f) => ({ ...f, style: v }))}>
                  <SelectTrigger className="w-full bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    {STYLES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
                  <SelectTrigger className="w-full bg-secondary/50 border-border/50">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.icon} {c.name}{c.parentId ? ` ↳` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Favorite + Color Label */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Favorite</Label>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, isFavorite: !f.isFavorite }))}
                  className={`flex items-center gap-2 h-9 px-3 rounded-md border border-border/50 bg-secondary/50 text-sm transition-colors w-full ${
                    form.isFavorite ? accentText : 'text-muted-foreground'
                  }`}
                >
                  <Star className={`w-4 h-4 ${form.isFavorite ? 'fill-current' : ''}`} />
                  {form.isFavorite ? 'Marked as favorite' : 'Not favorite'}
                </button>
              </div>
              <div className="space-y-1.5">
                <Label>Color Label</Label>
                <div className="flex items-center gap-1.5 h-9 px-2 rounded-md border border-border/50 bg-secondary/50">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, colorLabel: opt.value }))}
                      title={opt.label}
                      className={`w-5 h-5 rounded-full ${opt.dot} transition-transform ${
                        form.colorLabel === opt.value ? 'ring-2 ring-offset-1 ring-offset-card scale-110 ' + (theme === 'dark' ? 'ring-emerald-400' : 'ring-blue-500') : 'hover:scale-110'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Hide toggle (new feature) */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-md border border-border/50 bg-secondary/30">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="shrink-0 w-8 h-8 rounded-md bg-amber-500/15 flex items-center justify-center">
                  <EyeOff className="w-4 h-4 text-amber-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    Hide from All Prompts
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Hidden prompts disappear from the &quot;All Prompts&quot; view but remain visible inside their own category.
                  </p>
                </div>
              </div>
              <Switch
                checked={form.isHidden}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isHidden: v }))}
                aria-label="Hide from All Prompts"
              />
            </div>

            {/* Tags */}
            <div className="space-y-1.5">
              <Label>Tags</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Type a tag and press Enter..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  className="bg-secondary/50 border-border/50"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddTag}
                  className={`shrink-0 ${accentOutlineClass}`}
                >
                  Add
                </Button>
              </div>
              {form.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {form.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className={`${tagClass} cursor-pointer transition-colors`}
                      onClick={() => handleRemoveTag(tag)}
                    >
                      {tag}
                      <span className={`ml-1 ${tagXClass}`}>×</span>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Reference Images */}
            <div className="space-y-1.5">
              <Label>Reference Images</Label>
              <MediaUpload
                promptId={editingPrompt?.id || null}
                type="image"
                existingFiles={editingPrompt?.referenceImages?.map((img) => ({
                  id: img.id,
                  url: img.url,
                  fileName: img.fileName,
                })) || []}
                onDelete={editingPrompt ? async (imageId) => {
                  await deleteReferenceImage(editingPrompt.id, imageId);
                } : undefined}
                onAdded={editingPrompt ? () => refreshPrompt(editingPrompt.id) : undefined}
              />
            </div>

            {/* Reference Videos */}
            <div className="space-y-1.5">
              <Label>Reference Videos</Label>
              <MediaUpload
                promptId={editingPrompt?.id || null}
                type="video"
                existingFiles={editingPrompt?.referenceVideos?.map((vid) => ({
                  id: vid.id,
                  url: vid.url,
                  fileName: vid.fileName,
                  platform: vid.platform,
                })) || []}
                onDelete={editingPrompt ? async (videoId) => {
                  await deleteReferenceVideo(editingPrompt.id, videoId);
                } : undefined}
                onAdded={editingPrompt ? () => refreshPrompt(editingPrompt.id) : undefined}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => attemptClose('cancel')} className="text-muted-foreground">
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className={`${accentBtnClass} min-w-[100px]`}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : isEditing ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unsaved-changes confirmation (#22) */}
      <AlertDialog open={pendingClose !== null} onOpenChange={(open) => { if (!open) setPendingClose(null); }}>
        <AlertDialogContent className="bg-card border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have edits that haven&apos;t been saved. Leaving now will discard them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDiscard}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
