import { Space, Title } from "@mantine/core";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerVideo } from "../providers/Player";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import { ChapterList } from "./ChapterList";
import {
  type PlayerDrawerView,
  PlayerDrawerViewToggle,
} from "./PlayerDrawerViewToggle";
import { VideoList } from "./VideoList";

// The queue, or the current video's chapters if it has some.
export const PlayerList = memo(() => {
  const [view, setView] = useState<PlayerDrawerView>("queue");
  const { queue } = usePlaybackService();
  const { video } = usePlayerVideo();
  const { t } = useTranslation();

  const chapters = video?.chapters ?? [];

  return (
    <>
      {chapters.length > 0 ? (
        <PlayerDrawerViewToggle value={view} onChange={setView} />
      ) : (
        <Title order={4}>{t("player.queue")}</Title>
      )}
      <Space h="md" />
      {view === "chapters" && chapters.length > 0 ? (
        <ChapterList chapters={chapters} />
      ) : (
        <VideoList videos={queue} />
      )}
    </>
  );
});
