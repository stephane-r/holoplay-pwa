import { useState } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import { playbackService } from "../services/playback";
import type { CardVideo } from "../types/interfaces/Card";
import { notifyError } from "../utils/notify";
import { moveItem } from "../utils/reorder";

/**
 * The videos of one of the user's playlists, and how to move one. The new
 * order shows right away: waiting for the database would put the row back in
 * its old place for a moment.
 */
export const useReorderPlaylist = (playlistId: number, saved: CardVideo[]) => {
  const { t } = useTranslation();
  // Only until the database gives another list than the one it was made from.
  const [pending, setPending] = useState<{
    saved: CardVideo[];
    videos: CardVideo[];
  } | null>(null);
  const videos = pending?.saved === saved ? pending.videos : saved;

  const move = async (from: number, to: number) => {
    if (from === to || to < 0 || to >= videos.length) return;
    const moved = moveItem(videos, from, to);
    setPending({ saved, videos: moved });
    try {
      await database.movePlaylistVideo(playlistId, videos[from].videoId, to);
      playbackService.followPlaylistOrder(playlistId, videos, moved);
    } catch {
      setPending(null);
      notifyError({ title: t("error"), message: t("playlist.reorder.error") });
    }
  };

  return { videos, move };
};
