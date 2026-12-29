import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import type { CardVideo } from "../types/interfaces/Card";
import { notifyError } from "../utils/notify";
import { notifyUndo } from "../utils/notifyUndo";

export const useRemoveFromPlaylist = () => {
  const { t } = useTranslation();

  return async (playlistId: number, { videoId, title }: CardVideo) => {
    const removed = await database.removeVideoFromPlaylist(playlistId, videoId);
    if (!removed) return;

    notifyUndo({
      message: t("playlist.video.removed", { title }),
      undoLabel: t("button.undo"),
      onUndo: async () => {
        const restored = await database.restoreVideoToPlaylist(
          playlistId,
          removed.video,
          removed.index,
        );
        // The playlist itself was deleted in the meantime.
        if (!restored) {
          notifyError({ message: t("playlist.not.found") });
        }
      },
    });
  };
};
