import { Flex, Text, UnstyledButton } from "@mantine/core";
import { type FC, memo, useState } from "react";

import { useStableNavigate } from "../providers/Navigate";
import { usePlayerTime, usePlayerVideo } from "../providers/Player";
import { findChapter } from "../utils/findChapter";
import { ButtonDevicesAvailable } from "./ButtonDevicesAvailable";
import { ButtonDownload } from "./ButtonDownload";
import { ButtonFavorite } from "./ButtonFavorite";
import { ButtonPlayerModeVideo } from "./ButtonPlayerModeVideo";
import { ButtonRepeat } from "./ButtonRepeat";
import { ButtonShare } from "./ButtonShare";
import { PlayerActions } from "./PlayerActions";
import classes from "./PlayerDetails.module.css";
import { PlayerProgress } from "./PlayerProgress";
import { VolumeControl } from "./VolumeControl";

interface PlayerDetailsProps {
  // For phones: only the playback buttons in the main row, with favorite
  // next to the title and repeat among the secondary actions.
  compact?: boolean;
}

// The full-size player, artwork aside: what plays, then the controls, then
// everything secondary. Used by the mobile player and the wide side panel.
export const PlayerDetails: FC<PlayerDetailsProps> = memo(
  ({ compact = false }) => {
    const { video } = usePlayerVideo();
    const navigate = useStableNavigate();

    if (!video) return null;

    return (
      <div className={classes.container}>
        <Flex align="center" gap="sm">
          <div className={classes.heading}>
            {/* data-player-title: the mobile player animates its title from
              the mini bar to here (see useBottomSheet). */}
            <Text className={classes.title} lineClamp={3} data-player-title>
              {video.title}
            </Text>
            <UnstyledButton
              className={classes.author}
              onClick={() =>
                navigate(
                  `/channels/${video.authorId}?title=${encodeURIComponent(video.author)}`,
                )
              }
            >
              {video.author}
            </UnstyledButton>
          </div>
          {compact ? <ButtonFavorite render="player" iconSize={24} /> : null}
        </Flex>
        <div className={classes.progress} data-player-progress>
          <CurrentChapter />
          <PlayerProgress />
        </div>
        {compact ? (
          <div className={classes.compactControls}>
            <PlayerActions size="lg" />
          </div>
        ) : (
          <div className={classes.controls}>
            <ButtonRepeat iconSize={22} />
            <PlayerActions size="lg" />
            <ButtonFavorite render="player" iconSize={22} />
          </div>
        )}
        <div className={classes.volume}>
          <VolumeControl />
        </div>
        <Flex className={classes.secondary}>
          {compact ? <ButtonRepeat withCaption /> : null}
          <ButtonPlayerModeVideo render="button" />
          <ButtonDevicesAvailable withCaption />
          <ButtonDownload />
          <ButtonShare />
        </Flex>
        {video.description ? (
          <Description key={video.videoId} text={video.description} />
        ) : null}
      </div>
    );
  },
);

const CurrentChapter = memo(() => {
  const { video } = usePlayerVideo();
  const { currentTime } = usePlayerTime();
  const chapters = video?.chapters ?? [];

  if (!chapters.length) return null;

  return (
    <Text size="sm" c="dimmed" lineClamp={1} mb="xs">
      {/* Keeps its line even before the first chapter. */}
      {findChapter(chapters, currentTime ?? 0)?.title ?? "\u00a0"}
    </Text>
  );
});

const Description = memo(({ text }: { text: string }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <UnstyledButton
      className={classes.description}
      aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}
    >
      <Text
        size="sm"
        c="dimmed"
        lineClamp={expanded ? undefined : 2}
        style={{ whiteSpace: expanded ? "pre-line" : undefined }}
      >
        {text}
      </Text>
    </UnstyledButton>
  );
});
