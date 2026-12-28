import { ActionIcon, type ActionIconProps, Flex } from "@mantine/core";
import {
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconPlayerTrackPrev,
} from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayVideo } from "../hooks/usePlayVideo";
import { usePlayerState } from "../providers/Player";
import { usePlayerMode } from "../providers/PlayerMode";
import { playbackService } from "../services/playback";
import { usePlaybackService } from "../services/playback/usePlaybackService";

interface PlayerActionsProps {
  showTrackPrevious?: boolean;
  showTrackNext?: boolean;
}

export const PlayerActions: FC<PlayerActionsProps> = memo(
  ({ showTrackPrevious = true, showTrackNext = true }) => {
    const playerMode = usePlayerMode();
    const iconPlayPauseOnly = !showTrackPrevious && !showTrackNext;
    const iconPlayPauseOnlyProps: ActionIconProps = {
      size: iconPlayPauseOnly ? "lg" : "xl",
      radius: iconPlayPauseOnly ? "md" : "lg",
    };

    return (
      <Flex
        align="center"
        gap="lg"
        style={{ pointerEvents: playerMode === "video" ? "none" : "all" }}
      >
        {showTrackPrevious ? <ButtonPreviousVideo /> : null}
        <ButtonPlayPause
          {...iconPlayPauseOnlyProps}
          iconSize={iconPlayPauseOnly ? 16 : undefined}
        />
        {showTrackNext ? <ButtonNextVideo /> : null}
      </Flex>
    );
  },
);

interface ButtonNextVideoProps extends ActionIconProps {
  iconSize?: number;
}

const ButtonPlayPause: FC<ButtonNextVideoProps> = memo(
  ({ size, radius, iconSize }) => {
    const playerState = usePlayerState();

    return (
      <ActionIcon
        variant="filled"
        // Lets the mobile player animate its mini play button onto the
        // full one (see useBottomSheet).
        data-play-pause
        size={size}
        radius={radius}
        title={playerState.paused ? "Play" : "Pause"}
        onClick={playbackService.togglePlayPause}
      >
        {playerState.paused ? (
          <IconPlayerPlay size={iconSize} />
        ) : (
          <IconPlayerPause size={iconSize} />
        )}
      </ActionIcon>
    );
  },
);

const ButtonPreviousVideo = memo(() => {
  const { previousVideoId, currentVideoId } = usePlaybackService();
  const { loading } = usePlayVideo(previousVideoId ?? undefined);
  const { t } = useTranslation();

  // Enabled with no previous track too: it restarts the current one when
  // more than a few seconds in (see PlaybackService.previous).
  return (
    <ActionIcon
      size="lg"
      radius="md"
      title={t("player.previous.video")}
      disabled={!previousVideoId && !currentVideoId}
      onClick={playbackService.previous}
      loading={loading}
    >
      <IconPlayerTrackPrev size={16} />
    </ActionIcon>
  );
});

const ButtonNextVideo = memo(() => {
  const { nextVideoId } = usePlaybackService();
  const { loading } = usePlayVideo(nextVideoId ?? undefined);
  const { t } = useTranslation();

  return (
    <ActionIcon
      size="lg"
      radius="md"
      title={t("player.next.video")}
      disabled={!nextVideoId}
      onClick={playbackService.next}
      loading={loading}
    >
      <IconPlayerTrackNext size={16} />
    </ActionIcon>
  );
});
