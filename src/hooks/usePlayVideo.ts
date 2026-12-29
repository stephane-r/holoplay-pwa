import { type PlaylistId, playbackService } from "../services/playback";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import type { Video } from "../types/interfaces/Video";

export const usePlayVideo = (videoId?: string) => {
  const { loadingVideoId } = usePlaybackService();

  const loading = videoId
    ? loadingVideoId === videoId
    : loadingVideoId !== null;

  const handlePlay = (
    id: string,
    queue?: Video[],
    startAt?: number,
    playlistId?: PlaylistId,
  ) => playbackService.play(id, queue, startAt, playlistId);

  return {
    loading,
    handlePlay,
  };
};
