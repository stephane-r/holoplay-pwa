import qs from "qs";

import type { Channel } from "../types/interfaces/Channel";
import type { Playlist } from "../types/interfaces/Playlist";
import type { Video } from "../types/interfaces/Video";
import { invidiousFetch } from "./invidious";

// invidiousFetch throws Invidious' own `{ error: "..." }` message (e.g. an
// invalid/unavailable channel) instead of returning it as channel data.
export const getChannel = (authorId: string) =>
  invidiousFetch<Channel>(`/api/v1/channels/${authorId}`);

interface VideosData {
  data: Video[];
  continuation: string | null;
}

const continuationQuery = (continuation: string | null) =>
  qs.stringify(continuation ? { continuation } : {});

export const getChannelVideos = async (
  authorId: string,
  continuation: string | null = null,
): Promise<VideosData> => {
  const data = await invidiousFetch<{
    videos: Video[];
    continuation?: string | null;
  }>(`/api/v1/channels/${authorId}/videos?${continuationQuery(continuation)}`);

  return {
    data: data.videos ?? [],
    continuation: data.continuation ?? null,
  };
};

interface PlaylistsData {
  data: Playlist[];
  continuation: string | null;
}

export const getChannelPlaylists = async (
  authorId: string,
  continuation: string | null = null,
): Promise<PlaylistsData> => {
  const data = await invidiousFetch<{
    playlists: Playlist[];
    continuation?: string | null;
  }>(
    `/api/v1/channels/${authorId}/playlists?${continuationQuery(continuation)}`,
  );

  return {
    data: data.playlists ?? [],
    continuation: data.continuation ?? null,
  };
};
