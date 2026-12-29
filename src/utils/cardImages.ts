import type { CardChannel, CardPlaylist } from "../types/interfaces/Card";
import { getThumbnailQuality } from "./formatData";

const MOSAIC_SIZE = 4;

// Relative thumbnails are served by the current instance.
export const resolveImageUrl = (src: string, instanceUri: string) =>
  /^(https?:)?\/\//.test(src) ? src : `${instanceUri}${src}`;

// YouTube's own URL, turned into the path instances serve it from.
const getVideoThumbnailPath = (url: string | undefined) =>
  url?.match(/\/vi\/[^/]+\/[^/?]+/)?.[0];

// What illustrates a playlist: its first four videos, or a single image
// when there are fewer. Some lists (a channel's playlists) come without
// their videos, only with an image.
export const getPlaylistImages = (playlist: CardPlaylist): string[] => {
  const images = [
    ...new Set(
      playlist.videos
        .map(
          (video) =>
            video.thumbnail ??
            getThumbnailQuality(video.videoThumbnails ?? [], "medium"),
        )
        .filter(Boolean),
    ),
  ];
  if (images.length >= MOSAIC_SIZE) return images.slice(0, MOSAIC_SIZE);

  const image = images[0] ?? getVideoThumbnailPath(playlist.playlistThumbnail);
  return image ? [image] : [];
};

export const getChannelImage = (
  channel: Pick<CardChannel, "authorThumbnails"> & { thumbnail?: string },
): string | undefined =>
  channel.thumbnail ??
  (
    channel.authorThumbnails?.find((thumbnail) => thumbnail.width === 512) ??
    channel.authorThumbnails?.at(-1)
  )?.url;
