import { Menu } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconPlayerTrackNext, IconPlaylistAdd } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { playbackService } from "../services/playback";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import type { CardVideo } from "../types/interfaces/Card";
import type { Video } from "../types/interfaces/Video";

// "Play next" and "Add to queue", in a video's menu.
export const QueueMenuItems: FC<{ card: CardVideo }> = memo(({ card }) => {
  const { currentVideoId } = usePlaybackService();
  const { t } = useTranslation();

  // It's already playing.
  if (card.videoId === currentVideoId) return null;

  const handleClick = (position: "next" | "last") => {
    const isQueued = playbackService.addToQueue(
      card as unknown as Video,
      position,
    );
    // Nothing was playing: it starts right away.
    if (!isQueued) return;
    notifications.show({
      message: t(`player.queue.added.${position}`, { title: card.title }),
    });
  };

  return (
    <>
      <Menu.Item
        onClick={() => handleClick("next")}
        leftSection={<IconPlayerTrackNext size={16} />}
      >
        {t("menu.video.play.next")}
      </Menu.Item>
      <Menu.Item
        onClick={() => handleClick("last")}
        leftSection={<IconPlaylistAdd size={16} />}
      >
        {t("menu.video.add.queue")}
      </Menu.Item>
      <Menu.Divider />
    </>
  );
});
