'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, Link, X, Image as ImageIcon, Film, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTheme } from '@/lib/theme-provider';
import { toast } from 'sonner';

interface MediaUploadProps {
  promptId: string | null;
  type: 'image' | 'video';
  existingFiles?: Array<{
    id: string;
    url: string;
    fileName: string;
  }>;
  onDelete?: (fileId: string) => void;
}

export function MediaUpload({ promptId, type, existingFiles = [], onDelete }: MediaUploadProps) {
  const { theme } = useTheme();
  const [storageType, setStorageType] = useState<'local' | 'external'>('local');
  const [externalUrl, setExternalUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadEndpoint = type === 'image' ? '/api/upload/image' : '/api/upload/video';
  const acceptTypes = type === 'image' ? 'image/*' : 'video/*';
  const Icon = type === 'image' ? ImageIcon : Film;
  const typeName = type === 'image' ? 'Image' : 'Video';

  const accentBorder = theme === 'dark' ? 'border-emerald-500/50' : 'border-blue-500/50';
  const accentBg = theme === 'dark' ? 'bg-emerald-500/5' : 'bg-blue-500/5';
  const hoverBorder = theme === 'dark' ? 'hover:border-emerald-500/30' : 'hover:border-blue-500/30';
  const hoverBg = theme === 'dark' ? 'hover:bg-secondary/30' : 'hover:bg-secondary/30';
  const loaderIcon = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const btnClass = theme === 'dark'
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
    : 'bg-blue-600 hover:bg-blue-500 text-white';

  const handleFileUpload = useCallback(async (file: File) => {
    if (!promptId) {
      toast.error('Please save the prompt first before uploading files.');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('promptId', promptId);
      formData.append('storageType', 'local');

      const res = await fetch(uploadEndpoint, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error(`Failed to upload ${typeName.toLowerCase()}`);

      toast.success(`${typeName} uploaded successfully`);
    } catch {
      toast.error(`Failed to upload ${typeName.toLowerCase()}`);
    } finally {
      setIsUploading(false);
    }
  }, [promptId, uploadEndpoint, typeName]);

  const handleExternalUrl = useCallback(async () => {
    if (!promptId) {
      toast.error('Please save the prompt first before adding files.');
      return;
    }
    if (!externalUrl.trim()) {
      toast.error('Please enter a valid URL');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('promptId', promptId);
      formData.append('storageType', 'external');
      formData.append('externalUrl', externalUrl.trim());

      const res = await fetch(uploadEndpoint, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error(`Failed to add ${typeName.toLowerCase()}`);

      toast.success(`${typeName} added successfully`);
      setExternalUrl('');
    } catch {
      toast.error(`Failed to add ${typeName.toLowerCase()}`);
    } finally {
      setIsUploading(false);
    }
  }, [promptId, externalUrl, uploadEndpoint, typeName]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  }, [handleFileUpload]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
    e.target.value = '';
  }, [handleFileUpload]);

  return (
    <div className="space-y-3">
      {/* Existing files */}
      {existingFiles.length > 0 && (
        <div className={`grid ${type === 'image' ? 'grid-cols-3' : 'grid-cols-1'} gap-2`}>
          {existingFiles.map((file) => (
            <div key={file.id} className="relative group rounded-md overflow-hidden border border-border/50 bg-secondary/30">
              {type === 'image' ? (
                <div className="aspect-square relative">
                    <img
                    src={file.url}
                    alt={file.fileName}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2 p-2">
                  <Film className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-xs text-foreground truncate">{file.fileName}</span>
                </div>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(file.id)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload area */}
      <Tabs value={storageType} onValueChange={(v) => setStorageType(v as 'local' | 'external')}>
        <TabsList className="h-7">
          <TabsTrigger value="local" className="text-xs h-5 px-2 gap-1">
            <Upload className="w-3 h-3" />
            Local
          </TabsTrigger>
          <TabsTrigger value="external" className="text-xs h-5 px-2 gap-1">
            <Link className="w-3 h-3" />
            URL
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {storageType === 'local' ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all ${
            isDragOver
              ? `${accentBorder} ${accentBg}`
              : `border-border/50 ${hoverBorder} ${hoverBg}`
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={acceptTypes}
            onChange={handleFileSelect}
            className="hidden"
          />
          {isUploading ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <Loader2 className={`w-5 h-5 ${loaderIcon} animate-spin`} />
              <span className="text-xs text-muted-foreground">Uploading...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 py-1">
              <Icon className="w-5 h-5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                Drag & drop or click to browse
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex gap-2">
          <Input
            placeholder={`Enter ${typeName.toLowerCase()} URL...`}
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            className="h-8 text-xs bg-secondary/50 border-border/50"
          />
          <Button
            size="sm"
            onClick={handleExternalUrl}
            disabled={isUploading || !externalUrl.trim()}
            className={`h-8 ${btnClass} shrink-0`}
          >
            {isUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Add'}
          </Button>
        </div>
      )}
    </div>
  );
}
