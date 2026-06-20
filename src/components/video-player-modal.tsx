'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Film, Video, Youtube, Repeat, Volume2, VolumeX, Gauge, Globe, ExternalLink } from 'lucide-react';
import { usePromptStore } from '@/lib/store';
import { useTheme } from '@/lib/theme-provider';
import { resolveEmbedUrl } from '@/lib/video-platform';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

/**
 * VideoPlayerModal — full-screen video player.
 *
 * Features (#16):
 *  - Loop toggle (default on for reference material)
 *  - Mute toggle (default muted so autoplay isn't jarring)
 *  - Playback speed (0.5× / 0.75× / 1× / 1.25× / 1.5× / 2×)
 * Only applies to direct/local HTML5 <video> files. YouTube/Vimeo use their
 * native iframe controls.
 *
 * The controls inner component is keyed by the video URL so its state resets
 * naturally per-video (no setState-in-effect needed).
 */
export function VideoPlayerModal() {
  const { playingVideo, setPlayingVideo } = usePromptStore();
  const { theme } = useTheme();

  const accentText = theme === 'dark' ? 'text-emerald-400' : 'text-blue-500';
  const badgeBg =
    theme === 'dark'
      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
      : 'bg-blue-500/15 text-blue-600 border-blue-500/30';

  const platform = playingVideo?.platform || 'direct';
  const embedUrl =
    playingVideo && (platform === 'youtube' || platform === 'vimeo' || platform === 'link')
      ? resolveEmbedUrl(playingVideo.url, platform, true)
      : null;

  const PlatformIcon =
    platform === 'youtube' ? Youtube : platform === 'vimeo' ? Video : platform === 'link' ? Globe : Film;

  return (
    <AnimatePresence>
      {playingVideo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          onClick={() => setPlayingVideo(null)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-3xl rounded-2xl border border-border/50 bg-card shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
              <div className="flex items-center gap-2 min-w-0">
                <PlatformIcon className={`w-4 h-4 shrink-0 ${accentText}`} />
                <span className="text-sm font-medium text-foreground truncate">
                  {playingVideo.fileName}
                </span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-md border ${badgeBg} shrink-0 capitalize`}>
                  {playingVideo.kind}
                  {platform !== 'direct' && ` · ${platform}`}
                </span>
              </div>
              <button
                onClick={() => setPlayingVideo(null)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors shrink-0"
                aria-label="Close video"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Player */}
            <div className="bg-black relative">
              {embedUrl ? (
                platform === 'link' ? (
                  // Arbitrary web page: try to embed in an iframe, but many sites
                  // block framing (X-Frame-Options). Always show an "Open original"
                  // button so the user can view the page in a new tab regardless.
                  <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                    <iframe
                      src={embedUrl}
                      title={playingVideo.fileName}
                      className="absolute inset-0 w-full h-full bg-white"
                      sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                      referrerPolicy="no-referrer"
                    />
                    {/* If the page doesn't load, this overlay button is the escape hatch */}
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none">
                      <span className="text-[10px] px-2 py-1 rounded bg-black/70 text-white backdrop-blur-sm pointer-events-auto flex items-center gap-1">
                        <Globe className="w-3 h-3" />
                        Embedded web page
                      </span>
                      <a
                        href={playingVideo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pointer-events-auto flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md bg-white/90 text-black hover:bg-white transition-colors font-medium"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open original page
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                    <iframe
                      src={embedUrl}
                      title={playingVideo.fileName}
                      className="absolute inset-0 w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                )
              ) : (
                <DirectVideoPlayer
                  key={playingVideo.url}
                  url={playingVideo.url}
                  accentText={accentText}
                />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface DirectVideoPlayerProps {
  url: string;
  accentText: string;
}

function DirectVideoPlayer({ url, accentText }: DirectVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  // Sensible defaults: muted + looping so reference material replays smoothly
  const [loop, setLoop] = useState(true);
  const [muted, setMuted] = useState(true);
  const [speed, setSpeed] = useState(1);

  // Apply control changes to the underlying <video> element
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = speed;
    v.muted = muted;
    v.loop = loop;
  }, [speed, muted, loop]);

  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
  const ctrlBtn =
    'w-9 h-9 rounded-md flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors';

  return (
    <>
      <video
        ref={videoRef}
        src={url}
        controls
        autoPlay
        className="w-full max-h-[70vh]"
        preload="metadata"
      />
      {/* Custom control overlay */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center gap-1 px-3 py-2 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
        <button
          onClick={() => setLoop((v) => !v)}
          className={`${ctrlBtn} pointer-events-auto ${loop ? 'text-white bg-white/15' : ''}`}
          title={loop ? 'Loop: on' : 'Loop: off'}
          aria-label="Toggle loop"
        >
          <Repeat className="w-4 h-4" />
        </button>
        <button
          onClick={() => setMuted((v) => !v)}
          className={`${ctrlBtn} pointer-events-auto`}
          title={muted ? 'Unmute' : 'Mute'}
          aria-label="Toggle mute"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={`${ctrlBtn} pointer-events-auto gap-1 px-2 w-auto`}
              title="Playback speed"
              aria-label="Playback speed"
            >
              <Gauge className="w-4 h-4" />
              <span className="text-xs">{speed}×</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-28 bg-card border-border/50">
            {speeds.map((s) => (
              <DropdownMenuItem
                key={s}
                className="flex items-center justify-between cursor-pointer py-1.5"
                onClick={() => setSpeed(s)}
              >
                <span className="text-sm">{s}×</span>
                {speed === s && <span className={`text-xs ${accentText}`}>●</span>}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

