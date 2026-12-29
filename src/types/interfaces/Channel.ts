import type { VideoThumbnail } from "./Video";

export interface Channel {
  author: string;
  authorId: string;
  authorUrl: string;
  authorVerified: boolean;
  authorThumbnails: VideoThumbnail[];
  thumbnail: string;
  subCount: number;
  videoCount: number;
  description: string;
  descriptionHtml: string;
}
