import { Button } from "@mantine/core";
import { IconArrowsShuffle, IconPlayerPlayFilled } from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlayVideo } from "../hooks/usePlayVideo";
import type { PlaylistId } from "../services/playback";
import type { Video } from "../types/interfaces/Video";
import { shuffle } from "../utils/shuffle";

interface PlayAllButtonsProps {
  videos: Video[];
  // The playlist they come from, if any.
  playlistId?: PlaylistId;
}

export const PlayAllButtons: FC<PlayAllButtonsProps> = memo(
  ({ videos, playlistId }) => {
    const { t } = useTranslation();
    const { handlePlay } = usePlayVideo();
    const [starting, setStarting] = useState<"all" | "shuffle" | null>(null);

    const play = async (order: "all" | "shuffle") => {
      const queue = order === "shuffle" ? shuffle(videos) : videos;
      setStarting(order);
      await handlePlay(queue[0].videoId, queue, undefined, playlistId);
      setStarting(null);
    };

    return (
      <>
        <Button
          radius="xl"
          leftSection={<IconPlayerPlayFilled size={16} />}
          disabled={!videos.length}
          loading={starting === "all"}
          onClick={() => play("all")}
        >
          {t("button.play.all")}
        </Button>
        <Button
          radius="xl"
          variant="default"
          leftSection={<IconArrowsShuffle size={16} />}
          disabled={!videos.length}
          loading={starting === "shuffle"}
          onClick={() => play("shuffle")}
        >
          {t("button.shuffle")}
        </Button>
      </>
    );
  },
);
