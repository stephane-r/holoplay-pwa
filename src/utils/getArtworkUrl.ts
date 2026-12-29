import type { Video } from "../types/interfaces/Video";

// Not every video has a maxresdefault thumbnail.
export const getArtworkUrl = (video: Video): string | undefined =>
  (
    video.videoThumbnails?.find(
      (thumbnail) => thumbnail.quality === "maxresdefault",
    ) ?? video.videoThumbnails?.[0]
  )?.url;

// For small square slots. "medium" (320x180) is the only small size in
// 16:9: the others are 4:3, with black bars above and below the image.
export const getSmallArtworkUrl = (
  video: Video,
  instanceUri: string | undefined,
): string | undefined => {
  const url = video.videoThumbnails?.find(
    (thumbnail) => thumbnail.quality === "medium",
  )?.url;
  return url?.startsWith("/") ? `${instanceUri ?? ""}${url}` : url;
};
