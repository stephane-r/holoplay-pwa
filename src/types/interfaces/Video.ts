import type { Chapter } from "./Chapter";

export type ThumbnailQualityTypes =
  | "maxres"
  | "maxresdefault"
  | "sddefault"
  | "high"
  | "medium"
  | "default"
  | "start"
  | "middle"
  | "end";

type VideoTypes = "video" | "playlist" | "channel" | "scheduled" | "livestream";

export interface VideoThumbnail {
  width: number;
  height: number;
  quality: ThumbnailQualityTypes;
  url: string;
}

interface AdaptiveFormat {
  audioChannels: number;
  audioQuality: string;
  audioSampleRate: number;
  bitrate: string;
  clen: string;
  container: string;
  encoding: string;
  fps: number;
  index: string;
  init: string;
  itag: string;
  lmt: string;
  projectionType: string;
  type: string;
  url: string;
}

// Muxed (audio + video) progressive streams.
interface FormatStream {
  itag: string;
  type: string;
  container: string;
  quality: string;
  url: string;
}

export interface Video {
  videoId: string;
  title: string;
  type: VideoTypes;
  adaptiveFormats: AdaptiveFormat[];
  formatStreams?: FormatStream[];
  // DASH manifest; may still list working streams when the formats above
  // come back empty (see services/video.ts).
  dashUrl?: string;
  // Live streams only.
  hlsUrl?: string;
  videoThumbnails: VideoThumbnail[];
  thumbnail: string;
  recommendedVideos: Video[];
  allowRatings: boolean;
  author: string;
  authorId: string;
  description: string;
  descriptionHtml: string;
  genre: string;
  genreUrl?: string;
  isFamilyFriendly: boolean;
  isListed: boolean;
  isUpcoming: boolean;
  liveNow: boolean;
  likeCount: number;
  viewCount: number;
  published?: number;
  lengthSeconds: number;
  // Not an Invidious API field — derived client-side from `description` by
  // `getVideo` (see src/utils/chapters.ts), since Invidious doesn't expose
  // structured chapters (github.com/iv-org/invidious/pull/4111, unmerged).
  chapters: Chapter[];
}
