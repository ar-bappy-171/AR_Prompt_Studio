'use client';

import { useState } from 'react';
import { Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { usePromptStore } from '@/lib/store';
import { toast } from 'sonner';

export function GenerateDialog() {
  const {
    selectedPrompt,
    isGenerateDialogOpen,
    setGenerateDialogOpen,
    generateVideo,
    fetchPrompts,
  } = usePromptStore();

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleGenerate = async () => {
    if (!selectedPrompt) return;

    setIsGenerating(true);
    const success = await generateVideo(selectedPrompt.id);
    setIsGenerating(false);

    if (success) {
      setIsSuccess(true);
      toast.success('Video generation started!');
      fetchPrompts();
      setTimeout(() => {
        setIsSuccess(false);
        setGenerateDialogOpen(false);
      }, 2000);
    } else {
      toast.error('Failed to start video generation');
    }
  };

  const handleClose = () => {
    setGenerateDialogOpen(false);
    setIsGenerating(false);
    setIsSuccess(false);
  };

  return (
    <Dialog open={isGenerateDialogOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-md bg-card border-border/50">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            Generate Video
          </DialogTitle>
          <DialogDescription>
            Start video generation from your prompt.
          </DialogDescription>
        </DialogHeader>

        {selectedPrompt && (
          <div className="space-y-4">
            <div className="rounded-lg bg-secondary/30 p-3">
              <h4 className="text-sm font-medium mb-1">{selectedPrompt.title}</h4>
              <p className="text-xs text-muted-foreground line-clamp-3">{selectedPrompt.promptText}</p>
            </div>

            {isGenerating && (
              <div className="flex flex-col items-center gap-3 py-6">
                <div className="relative">
                  <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-emerald-300" />
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">Generating your video...</p>
                <p className="text-xs text-muted-foreground/70">This may take a few moments</p>
              </div>
            )}

            {isSuccess && (
              <div className="flex flex-col items-center gap-3 py-6">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                <p className="text-sm text-emerald-400 font-medium">Generation started successfully!</p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {!isGenerating && !isSuccess && (
            <>
              <Button variant="ghost" onClick={handleClose} className="text-muted-foreground">
                Cancel
              </Button>
              <Button
                onClick={handleGenerate}
                className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Generate
              </Button>
            </>
          )}
          {isSuccess && (
            <Button variant="ghost" onClick={handleClose} className="text-muted-foreground">
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
