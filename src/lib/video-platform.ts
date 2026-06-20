import type { VideoPlatform } from '@/lib/types';

// Extract YouTube video ID from various URL formats
export function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

// Extract Vimeo video ID from various URL formats
export function extractVimeoId(url: string): string | null {
  const patterns = [
    /vimeo\.com\/(\d+)/,
    /vimeo\.com\/video\/(\d+)/,
    /player\.vimeo\.com\/video\/(\d+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

// Build a YouTube embed URL (autoplay enabled)
export function youtubeEmbedUrl(url: string, autoplay = true): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    rel: '0',
    modestbranding: '1',
  });
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

// Build a Vimeo embed URL (autoplay enabled)
export function vimeoEmbedUrl(url: string, autoplay = true): string | null {
  const id = extractVimeoId(url);
  if (!id) return null;
  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
  });
  return `https://player.vimeo.com/video/${id}?${params.toString()}`;
}

// Build a YouTube thumbnail URL
export function youtubeThumbnail(url: string): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

// Build a Vimeo thumbnail URL — requires fetching from the Vimeo oEmbed API.
// For simplicity and to avoid blocking, we just return null and the caller
// falls back to a generic poster. (Vimeo thumbnails require an API call.)
export function vimeoThumbnail(_url: string): string | null {
  return null;
}

/**
 * Classify ANY URL into a video platform.
 *
 * Priority:
 *   1. YouTube (any URL format)
 *   2. Vimeo (any URL format)
 *   3. Direct video file (URL ends in .mp4/.webm/.mov/.ogg/.ogv/.mkv/.m3u8)
 *   4. 'link' — any other web page (blog post, news article, streaming site
 *      page, etc.). We store it and let the player try to embed it; if the
 *      site blocks framing, the user gets an "Open original page" button.
 */
export function classifyVideoUrl(url: string): VideoPlatform {
  if (extractYouTubeId(url)) return 'youtube';
  if (extractVimeoId(url)) return 'vimeo';
  if (/\.(mp4|webm|mov|ogg|ogv|mkv|m3u8)(\?|#|$)/i.test(url)) return 'direct';
  return 'link';
}

// Resolve a thumbnail URL for a reference video based on its platform
export function resolveVideoThumbnail(
  url: string,
  platform?: VideoPlatform
): string | null {
  if (platform === 'youtube') return youtubeThumbnail(url);
  if (platform === 'vimeo') return vimeoThumbnail(url);
  return null; // direct/link/local — use the video element or a placeholder
}

// Resolve an embed URL for a video (used by the modal player)
export function resolveEmbedUrl(
  url: string,
  platform?: VideoPlatform,
  autoplay = true
): string | null {
  if (platform === 'youtube') return youtubeEmbedUrl(url, autoplay);
  if (platform === 'vimeo') return vimeoEmbedUrl(url, autoplay);
  if (platform === 'link') return url; // try to iframe the page directly
  return null; // direct/local — use <video> element
}

// Extract a readable hostname/label from a URL (used for 'link' platform fileNames)
export function urlHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 40);
  }
}
