import type { Prompt, ReferenceImage, ReferenceVideo, ThumbnailType, VideoPlatform } from '@/lib/types';
import { resolveVideoThumbnail } from '@/lib/video-platform';

export interface ResolvedThumbnail {
  /** What kind of media to render in the card / detail header */
  kind: 'image' | 'video' | 'none';
  /** For kind === 'image': the image URL. For kind === 'video' direct: the video URL. null for embed platforms handled by caller. */
  url: string | null;
  /** When kind === 'video', the platform so the caller can render an embed or native <video> */
  platform: VideoPlatform;
  /** The originating media id (for highlight/active state in the picker) */
  mediaId: string | null;
  /** Whether the card should autoplay (only for direct video files; embedded videos can't autoplay silently) */
  autoplay: boolean;
  /** Optional YouTube thumbnail URL (for kind === 'video' && platform === 'youtube') */
  poster: string | null;
}

/**
 * Resolve which reference media to use as the thumbnail for a prompt.
 *
 * Behaviour (per product spec for feature #15):
 *  - thumbnailType === 'video': force the first reference video (if any).
 *  - thumbnailType === 'image': force the first reference image (if any).
 *  - thumbnailType === 'auto' (default):
 *      • If the prompt has at least one reference video -> use the video (autoplay it on the card).
 *      • Else if it has a reference image -> use the image.
 *      • Else -> none (placeholder).
 *  - If thumbnailMediaId is set, prefer the media with that id within the chosen type.
 *  - Always falls back gracefully if the chosen media was deleted.
 */
export function resolveThumbnail(prompt: Prompt): ResolvedThumbnail {
  const type: ThumbnailType = (prompt.thumbnailType as ThumbnailType) || 'auto';
  const videos: ReferenceVideo[] = prompt.referenceVideos ?? [];
  const images: ReferenceImage[] = prompt.referenceImages ?? [];

  const pickVideo = (): ResolvedThumbnail => {
    let v = videos.find((vv) => vv.id === prompt.thumbnailMediaId);
    if (!v) v = videos[0];
    if (!v) return { kind: 'none', url: null, platform: 'direct', mediaId: null, autoplay: false, poster: null };
    const platform = (v.platform as VideoPlatform) || 'direct';
    // Only direct/local video files can autoplay silently as a thumbnail.
    // YouTube/Vimeo are rendered as a poster image (with a play affordance).
    // 'link' (arbitrary web page) can't autoplay — show a placeholder with a play button.
    const autoplay = platform === 'direct';
    const poster = platform === 'youtube' ? resolveVideoThumbnail(v.url, platform) : null;
    return { kind: 'video', url: v.url, platform, mediaId: v.id, autoplay, poster };
  };

  const pickImage = (): ResolvedThumbnail => {
    let img = images.find((ii) => ii.id === prompt.thumbnailMediaId);
    if (!img) img = images[0];
    if (!img) return { kind: 'none', url: null, platform: 'direct', mediaId: null, autoplay: false, poster: null };
    return { kind: 'image', url: img.url, platform: 'direct', mediaId: img.id, autoplay: false, poster: null };
  };

  if (type === 'video') {
    return videos.length > 0 ? pickVideo() : (images.length > 0 ? pickImage() : { kind: 'none', url: null, platform: 'direct', mediaId: null, autoplay: false, poster: null });
  }
  if (type === 'image') {
    return images.length > 0 ? pickImage() : (videos.length > 0 ? pickVideo() : { kind: 'none', url: null, platform: 'direct', mediaId: null, autoplay: false, poster: null });
  }
  // auto
  if (videos.length > 0) return pickVideo();
  if (images.length > 0) return pickImage();
  return { kind: 'none', url: null, platform: 'direct', mediaId: null, autoplay: false, poster: null };
}
