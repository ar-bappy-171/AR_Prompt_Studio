'use client';

import { useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MediaUpload } from '@/components/media-upload';
import { usePromptStore } from '@/lib/store';
import type { Prompt, CreatePromptData } from '@/lib/types';
import { toast } from 'sonner';

const STYLES = [
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'anime', label: 'Anime' },
  { value: 'realistic', label: 'Realistic' },
  { value: 'abstract', label: 'Abstract' },
  { value: 'watercolor', label: 'Watercolor' },
  { value: '3d-render', label: '3D Render' },
];

const CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'animation', label: 'Animation' },
  { value: 'abstract', label: 'Abstract' },
  { value: 'nature', label: 'Nature' },
];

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
  } = usePromptStore();

  const [title, setTitle] = useState('');
  const [promptText, setPromptText] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [style, setStyle] = useState('');
  const [category, setCategory] = useState('general');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isEditing = !!editingPrompt;

  useEffect(() => {
    if (editingPrompt) {
      setTitle(editingPrompt.title);
      setPromptText(editingPrompt.promptText);
      setNegativePrompt(editingPrompt.negativePrompt || '');
      setStyle(editingPrompt.style || '');
      setCategory(editingPrompt.category || 'general');
      setTags(editingPrompt.tags?.map((t) => t.name) || []);
    } else {
      resetForm();
    }
  }, [editingPrompt]);

  const resetForm = () => {
    setTitle('');
    setPromptText('');
    setNegativePrompt('');
    setStyle('');
    setCategory('general');
    setTags([]);
    setTagInput('');
  };

  const handleClose = () => {
    setCreateDialogOpen(false);
    setEditingPrompt(null);
    resetForm();
  };

  const handleAddTag = useCallback(() => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
    }
    setTagInput('');
  }, [tagInput, tags]);

  const handleRemoveTag = useCallback((tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  }, [tags]);

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!promptText.trim()) {
      toast.error('Prompt text is required');
      return;
    }

    setIsSaving(true);
    try {
      const data: CreatePromptData = {
        title: title.trim(),
        promptText: promptText.trim(),
        negativePrompt: negativePrompt.trim() || undefined,
        style: style || undefined,
        category: category || undefined,
        tags: tags.length > 0 ? tags : undefined,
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
    <Dialog open={isCreateDialogOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent
        className="sm:max-w-2xl max-h-[85vh] overflow-y-auto bg-card border-border/50"
        onInteractOutside={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Prompt' : 'Create New Prompt'}</DialogTitle>
          <DialogDescription>
            {isEditing ? 'Update your video generation prompt.' : 'Define your video generation prompt with reference materials.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="Enter prompt title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-secondary/50 border-border/50"
            />
          </div>

          {/* Prompt Text */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="promptText">Prompt Text</Label>
              <span className="text-xs text-muted-foreground">{promptText.length} chars</span>
            </div>
            <Textarea
              id="promptText"
              placeholder="Describe the video you want to generate..."
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              rows={5}
              className="bg-secondary/50 border-border/50 resize-none"
            />
          </div>

          {/* Negative Prompt */}
          <div className="space-y-1.5">
            <Label htmlFor="negativePrompt">Negative Prompt</Label>
            <Textarea
              id="negativePrompt"
              placeholder="What to avoid in the generation..."
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              rows={2}
              className="bg-secondary/50 border-border/50 resize-none"
            />
          </div>

          {/* Style & Category */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Style</Label>
              <Select value={style} onValueChange={setStyle}>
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
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-full bg-secondary/50 border-border/50">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
                className="shrink-0 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
              >
                Add
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 cursor-pointer hover:bg-emerald-500/20 transition-colors"
                    onClick={() => handleRemoveTag(tag)}
                  >
                    {tag}
                    <span className="ml-1 text-emerald-400/60">×</span>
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
              })) || []}
              onDelete={editingPrompt ? async (videoId) => {
                await deleteReferenceVideo(editingPrompt.id, videoId);
              } : undefined}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={handleClose} className="text-muted-foreground">
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="bg-emerald-600 hover:bg-emerald-500 text-white min-w-[100px]"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : isEditing ? 'Update' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
