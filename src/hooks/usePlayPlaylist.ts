import { t } from "i18next";
import { useState } from "react";

import { database } from "../services/database";
import { getPlaylist as getRemotePlaylist } from "../services/playlist";
import type { Video } from "../types/interfaces/Video";
import { notifyError } from "../utils/notify";
import { isLocalPlaylistId } from "../utils/playlistIdentity";
import { usePlayVideo } from "./usePlayVideo";

export const usePlayPlaylist = () => {
  const [loading, setLoading] = useState(false);
  const { handlePlay: play } = usePlayVideo();

  const handlePlay = async (playlistId: string | number) => {
    setLoading(true);

    try {
      const data = isLocalPlaylistId(playlistId)
        ? await database.getPlaylist(Number(playlistId))
        : await getRemotePlaylist(playlistId as string);
      if (!data) {
        throw new Error("Playlist not found");
      }
      const [firstVideo] = data.videos as Video[];
      if (!firstVideo) {
        throw new Error("Playlist is empty");
      }

      play(firstVideo.videoId, data.videos as Video[], undefined, playlistId);
    } catch {
      notifyError({
        title: t("error"),
        message: t("playlist.play.error"),
      });
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    handlePlay,
  };
};
