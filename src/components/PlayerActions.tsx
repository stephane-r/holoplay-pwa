import { ActionIcon, Flex } from "@mantine/core";
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerTrackNextFilled,
  IconPlayerTrackPrevFilled,
  IconRewindBackward30,
  IconRewindForward30,
} from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayVideo } from "../hooks/usePlayVideo";
import { usePlayerState } from "../providers/Player";
import { usePlayerMode } from "../providers/PlayerMode";
import { playbackService } from "../services/playback";
import { audioController } from "../services/playback/audioController";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import { PlayerIconButton } from "./PlayerIconButton";

const SKIP_SECONDS = 30;

type PlayerActionsSize = "sm" | "md" | "lg";

const SIZES: Record<
  PlayerActionsSize,
  { button: number; playIcon: number; trackIcon: number; gap: number | string }
> = {
  sm: { button: 40, playIcon: 18, trackIcon: 15, gap: 4 },
  md: { button: 44, playIcon: 20, trackIcon: 18, gap: 10 },
  // Fluid gap, which the layout can override.
  lg: {
    button: 68,
    playIcon: 30,
    trackIcon: 26,
    gap: "var(--player-actions-gap, clamp(2px, 3vw - 8px, 14px))",
  },
};

interface PlayerActionsProps {
  size?: PlayerActionsSize;
  showPlayPause?: boolean;
  showTrackPrevious?: boolean;
  showTrackNext?: boolean;
}

export const PlayerActions: FC<PlayerActionsProps> = memo(
  ({
    size = "md",
    showPlayPause = true,
    showTrackPrevious = true,
    showTrackNext = true,
  }) => {
    const playerMode = usePlayerMode();
    const { button, playIcon, trackIcon, gap } = SIZES[size];
    // No room for them in the mini player.
    const showSkip = size !== "sm";

    return (
      <Flex
        align="center"
        style={{ gap, pointerEvents: playerMode === "video" ? "none" : "all" }}
      >
        {showTrackPrevious ? (
          <ButtonPreviousVideo iconSize={trackIcon} />
        ) : null}
        {showSkip ? (
          <ButtonSkip direction="backward" iconSize={trackIcon} />
        ) : null}
        {showPlayPause ? (
          <ButtonPlayPause size={button} iconSize={playIcon} />
        ) : null}
        {showSkip ? (
          <ButtonSkip direction="forward" iconSize={trackIcon} />
        ) : null}
        {showTrackNext ? <ButtonNextVideo iconSize={trackIcon} /> : null}
      </Flex>
    );
  },
);

interface ButtonPlayPauseProps {
  size: number;
  iconSize: number;
}

const ButtonPlayPause: FC<ButtonPlayPauseProps> = memo(({ size, iconSize }) => {
  const { paused } = usePlayerState();
  const { t } = useTranslation();
  const label = t(paused ? "button.play" : "button.pause");

  return (
    <ActionIcon
      variant="filled"
      color="white"
      c="dark.9"
      // Lets the mobile player animate its mini play button onto the
      // full one (see useBottomSheet).
      data-play-pause
      size={size}
      radius="50%"
      title={label}
      aria-label={label}
      onClick={playbackService.togglePlayPause}
    >
      {paused ? (
        <IconPlayerPlayFilled size={iconSize} />
      ) : (
        <IconPlayerPauseFilled size={iconSize} />
      )}
    </ActionIcon>
  );
});

interface ButtonTrackProps {
  iconSize: number;
}

const ButtonPreviousVideo: FC<ButtonTrackProps> = memo(({ iconSize }) => {
  const { previousVideoId, currentVideoId } = usePlaybackService();
  const { loading } = usePlayVideo(previousVideoId ?? undefined);
  const { t } = useTranslation();

  // Enabled with no previous track too: it restarts the current one when
  // more than a few seconds in (see PlaybackService.previous).
  return (
    <PlayerIconButton
      label={t("player.previous.video")}
      disabled={(!previousVideoId && !currentVideoId) || loading}
      onClick={playbackService.previous}
    >
      <IconPlayerTrackPrevFilled size={iconSize} />
    </PlayerIconButton>
  );
});

const ButtonNextVideo: FC<ButtonTrackProps> = memo(({ iconSize }) => {
  const { nextVideoId } = usePlaybackService();
  const { loading } = usePlayVideo(nextVideoId ?? undefined);
  const { t } = useTranslation();

  return (
    <PlayerIconButton
      label={t("player.next.video")}
      disabled={!nextVideoId || loading}
      onClick={playbackService.next}
    >
      <IconPlayerTrackNextFilled size={iconSize} />
    </PlayerIconButton>
  );
});

interface ButtonSkipProps extends ButtonTrackProps {
  direction: "backward" | "forward";
}

const ButtonSkip: FC<ButtonSkipProps> = memo(({ direction, iconSize }) => {
  const { live } = usePlayerState();
  const { t } = useTranslation();
  const isForward = direction === "forward";
  const Icon = isForward ? IconRewindForward30 : IconRewindBackward30;

  const handleClick = () => {
    audioController.seek(
      audioController.getPosition() +
        (isForward ? SKIP_SECONDS : -SKIP_SECONDS),
    );
  };

  return (
    <PlayerIconButton
      label={t(isForward ? "player.skip.forward" : "player.skip.backward", {
        seconds: SKIP_SECONDS,
      })}
      disabled={live}
      onClick={handleClick}
    >
      {/* Line icon with a number in it: needs a bit more room than the
          filled ones to be as readable. */}
      <Icon size={iconSize + 4} stroke={1.8} />
    </PlayerIconButton>
  );
});
