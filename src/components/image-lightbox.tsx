'use client';

import { useEffect, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';

interface ImageLightboxProps {
  images: Array<{ url: string; fileName: string }>;
  open: boolean;
  startIndex?: number;
  onClose: () => void;
}

/**
 * ImageLightbox — full-screen image viewer with zoom & navigation (#18).
 * Keyboard: ← → to navigate, +/- to zoom, 0 to reset, Esc to close.
 *
 * Note: index/zoom are reset by rendering the inner component with a `key`
 * whenever the lightbox opens, so we don't need setState-in-effect.
 */
export function ImageLightbox({ images, open, startIndex = 0, onClose }: ImageLightboxProps) {
  return (
    <AnimatePresence>
      {open && images.length > 0 && (
        <ImageLightboxInner
          key="open"
          images={images}
          startIndex={startIndex}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  );
}

function ImageLightboxInner({ images, startIndex = 0, onClose }: Omit<ImageLightboxProps, 'open'> & { images: Array<{ url: string; fileName: string }> }) {
  const [index, setIndex] = useState(startIndex);
  const [zoom, setZoom] = useState(1);

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % images.length);
    setZoom(1);
  }, [images.length]);

  const goPrev = useCallback(() => {
    setIndex((i) => (i - 1 + images.length) % images.length);
    setZoom(1);
  }, [images.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && images.length > 1) goNext();
      else if (e.key === 'ArrowLeft' && images.length > 1) goPrev();
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(4, z + 0.25));
      else if (e.key === '-') setZoom((z) => Math.max(0.5, z - 0.25));
      else if (e.key === '0') setZoom(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [images.length, goNext, goPrev, onClose]);

  const current = images[index];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-md"
      onClick={onClose}
    >
      {/* Top bar */}
      <div
        className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/60 to-transparent"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="text-sm font-medium text-white truncate">{current.fileName}</p>
          <p className="text-xs text-white/60">
            {index + 1} / {images.length} · {Math.round(zoom * 100)}%
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
            className="w-9 h-9 rounded-md flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Zoom out"
            title="Zoom out (-)"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom(1)}
            className="h-9 px-2.5 rounded-md flex items-center justify-center text-xs text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            title="Reset zoom (0)"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
            className="w-9 h-9 rounded-md flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Zoom in"
            title="Zoom in (+)"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-white/20 mx-1" />
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-md flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Prev / Next */}
      {images.length > 1 && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); goPrev(); }}
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); goNext(); }}
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            aria-label="Next image"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Image */}
      <motion.div
        key={current.url}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="max-w-[92vw] max-h-[85vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
        style={{ cursor: zoom > 1 ? 'grab' : 'default' }}
      >
        <img
          src={current.url}
          alt={current.fileName}
          className="max-w-[92vw] max-h-[85vh] object-contain transition-transform duration-150 select-none"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
          draggable={false}
        />
      </motion.div>
    </motion.div>
  );
}

