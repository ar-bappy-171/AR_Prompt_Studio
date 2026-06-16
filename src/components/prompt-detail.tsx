'use client';

import { Camera, Film, Pencil, Play, Trash2, Image as ImageIcon, Video, Copy, Hash } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { StatusBadge } from '@/components/status-badge';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import type { Prompt } from '@/lib/types';
import { toast } from 'sonner';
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

function formatSerialNumber(num: number): string {
  return `#${String(num).padStart(3, '0')}`;
}

export function PromptDetail() {
  const {
    selectedPrompt,
    isDetailSheetOpen,
    setDetailSheetOpen,
    setSelectedPrompt,
    setEditingPrompt,
    setGenerateDialogOpen,
    deletePrompt,
    fetchPrompts,
  } = usePromptStore();
  const { theme } = useTheme();

  if (!selectedPrompt) return null;

  const accentBtnClass = theme === 'dark'
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
    : 'bg-blue-600 hover:bg-blue-500 text-white';

  const tagClass = theme === 'dark'
    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    : 'bg-blue-500/10 text-blue-600 border-blue-500/20';

  const iconAccentClass = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const iconTealClass = theme === 'dark' ? 'text-teal-400' : 'text-blue-400';

  const genBtnClass = theme === 'dark'
    ? 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10'
    : 'text-blue-500 hover:text-blue-400 hover:bg-blue-500/10';

  const genBadgeCompleted = theme === 'dark'
    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    : 'bg-blue-500/20 text-blue-600 border-blue-500/30';

  const handleEdit = () => {
    setDetailSheetOpen(false);
    setEditingPrompt(selectedPrompt);
  };

  const handleGenerate = () => {
    setGenerateDialogOpen(true);
  };

  const handleDelete = async () => {
    const success = await deletePrompt(selectedPrompt.id);
    if (success) {
      toast.success('Prompt deleted');
      setDetailSheetOpen(false);
      setSelectedPrompt(null);
      fetchPrompts();
    } else {
      toast.error('Failed to delete prompt');
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(selectedPrompt.promptText);
      toast.success('Prompt copied to clipboard!');
    } catch {
      toast.error('Failed to copy prompt');
    }
  };

  return (
    <Sheet open={isDetailSheetOpen} onOpenChange={(open) => {
      setDetailSheetOpen(open);
      if (!open) setSelectedPrompt(null);
    }}>
      <SheetContent side="right" className="sm:max-w-lg w-full p-0 bg-card border-border/50">
        <ScrollArea className="h-full">
          <SheetHeader className="p-6 pb-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Hash className={`w-4 h-4 ${iconAccentClass}`} />
                  <span className={`text-sm font-bold ${theme === 'dark' ? 'text-emerald-400' : 'text-blue-600'}`}>
                    {formatSerialNumber(selectedPrompt.serialNumber)}
                  </span>
                </div>
                <SheetTitle className="text-lg leading-tight">{selectedPrompt.title}</SheetTitle>
                <SheetDescription className="text-xs capitalize">
                  {selectedPrompt.category} · {selectedPrompt.style || 'No style'}
                </SheetDescription>
              </div>
              <StatusBadge status={selectedPrompt.status as Prompt['status']} />
            </div>
          </SheetHeader>

          <div className="px-6 pb-6 space-y-5">
            {/* Actions */}
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleGenerate}
                className={`${accentBtnClass} gap-1.5 flex-1`}
              >
                <Play className="w-3.5 h-3.5" />
                Generate Video
              </Button>
              <Button size="sm" variant="outline" onClick={handleEdit} className="gap-1.5">
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="outline" className="gap-1.5 text-destructive hover:bg-destructive/10 border-destructive/30">
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card border-border/50">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Prompt</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete &quot;{selectedPrompt.title}&quot;? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>

            <Separator className="bg-border/50" />

            {/* Prompt Text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-foreground">Prompt</h4>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCopyPrompt}
                  className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Copy className="w-3 h-3" />
                  Copy
                </Button>
              </div>
              <div className="rounded-lg bg-secondary/30 p-3 text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                {selectedPrompt.promptText}
              </div>
            </div>

            {/* Negative Prompt */}
            {selectedPrompt.negativePrompt && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-foreground">Negative Prompt</h4>
                <div className="rounded-lg bg-secondary/30 p-3 text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {selectedPrompt.negativePrompt}
                </div>
              </div>
            )}

            {/* Tags */}
            {selectedPrompt.tags && selectedPrompt.tags.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-foreground">Tags</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedPrompt.tags.map((tag) => (
                    <Badge key={tag.id} variant="secondary" className={tagClass}>
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Separator className="bg-border/50" />

            {/* Reference Images */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <Camera className={`w-4 h-4 ${iconAccentClass}`} />
                Reference Images
                <span className="text-xs text-muted-foreground">({selectedPrompt.referenceImages?.length || 0})</span>
              </h4>
              {selectedPrompt.referenceImages && selectedPrompt.referenceImages.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {selectedPrompt.referenceImages.map((img) => (
                    <div key={img.id} className="rounded-lg overflow-hidden border border-border/50 bg-secondary/20">
                      <div className="aspect-square relative">
                        <img
                          src={img.url}
                          alt={img.fileName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-1.5">
                        <p className="text-[10px] text-muted-foreground truncate">{img.fileName}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 rounded-lg border border-dashed border-border/50 bg-secondary/20">
                  <ImageIcon className="w-6 h-6 text-muted-foreground/40 mb-1" />
                  <p className="text-xs text-muted-foreground">No reference images</p>
                </div>
              )}
            </div>

            {/* Reference Videos */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <Film className={`w-4 h-4 ${iconTealClass}`} />
                Reference Videos
                <span className="text-xs text-muted-foreground">({selectedPrompt.referenceVideos?.length || 0})</span>
              </h4>
              {selectedPrompt.referenceVideos && selectedPrompt.referenceVideos.length > 0 ? (
                <div className="space-y-2">
                  {selectedPrompt.referenceVideos.map((vid) => (
                    <div key={vid.id} className="rounded-lg overflow-hidden border border-border/50 bg-secondary/20">
                      <video
                        src={vid.url}
                        controls
                        className="w-full max-h-40"
                        preload="metadata"
                      />
                      <div className="p-1.5">
                        <p className="text-[10px] text-muted-foreground truncate">{vid.fileName}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 rounded-lg border border-dashed border-border/50 bg-secondary/20">
                  <Video className="w-6 h-6 text-muted-foreground/40 mb-1" />
                  <p className="text-xs text-muted-foreground">No reference videos</p>
                </div>
              )}
            </div>

            <Separator className="bg-border/50" />

            {/* Generated Videos */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <Play className={`w-4 h-4 ${iconAccentClass}`} />
                Generated Videos
                <span className="text-xs text-muted-foreground">({selectedPrompt.generatedVideos?.length || 0})</span>
              </h4>
              {selectedPrompt.generatedVideos && selectedPrompt.generatedVideos.length > 0 ? (
                <div className="space-y-2">
                  {selectedPrompt.generatedVideos.map((gen) => (
                    <div key={gen.id} className="rounded-lg overflow-hidden border border-border/50 bg-secondary/20">
                      <video
                        src={gen.url}
                        controls
                        className="w-full max-h-48"
                        preload="metadata"
                      />
                      <div className="p-2 flex items-center justify-between">
                        <p className="text-xs text-muted-foreground truncate">{gen.fileName}</p>
                        <Badge variant="outline" className={`text-[10px] ${
                          gen.status === 'completed' ? genBadgeCompleted : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                        }`}>
                          {gen.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 rounded-lg border border-dashed border-border/50 bg-secondary/20">
                  <Film className="w-6 h-6 text-muted-foreground/40 mb-1" />
                  <p className="text-xs text-muted-foreground">No generated videos yet</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleGenerate}
                    className={`mt-2 ${genBtnClass} text-xs h-7`}
                  >
                    Generate one now
                  </Button>
                </div>
              )}
            </div>

            {/* Metadata */}
            <Separator className="bg-border/50" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p>Serial: {formatSerialNumber(selectedPrompt.serialNumber)}</p>
              <p>Created: {new Date(selectedPrompt.createdAt).toLocaleDateString()}</p>
              <p>Updated: {new Date(selectedPrompt.updatedAt).toLocaleDateString()}</p>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
