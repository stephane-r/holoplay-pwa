import { ActionIcon, Box, CloseButton, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconChevronRight, IconInfoCircle } from "@tabler/icons-react";
import { YouTubeVideo } from "@videojs/react/media/youtube-video";
import { VideoPlayer, VideoSkin } from "@videojs/react/video";
import "@videojs/react/video/skin.css";
import type { YouTubeAdapter } from "@videojs/youtube-video";
import { memo, useEffect, useMemo, useRef } from "react";

import { usePlayerState, usePlayerVideo } from "../providers/Player";
import { useSetPlayerMode } from "../providers/PlayerMode";
import { useSetVideoIframeVisibility } from "../providers/VideoIframeVisibility";
import { playbackService } from "../services/playback";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import { ModalVideoIframeInformation } from "./ModalVideoIframeInformation";
import classes from "./VideoIframe.module.css";

export const VideoIframe = memo(() => {
  const { video } = usePlayerVideo();
  const playerState = usePlayerState();
  const { embedStartTime } = usePlaybackService();

  if (!video) {
    return null;
  }

  return (
    <Box className={classes.box}>
      <ButtonHide />
      <ButtonInformation />
      <ButtonClose />
      <Video
        loop={playerState.repeat}
        video={video}
        startTime={embedStartTime}
      />
    </Box>
  );
});

type PlayingVideo = NonNullable<ReturnType<typeof usePlayerVideo>["video"]>;

const Video = ({
  loop,
  video,
  startTime,
}: {
  loop: boolean;
  video: PlayingVideo;
  startTime: number;
}) => {
  const mediaRef = useRef<YouTubeAdapter>(null);

  // Lets PlaybackService resume the audio where the video is when leaving
  // video mode (only seeks used to be synced, so normal playback in the
  // embed was lost).
  useEffect(() => {
    playbackService.registerEmbedPosition(
      () => mediaRef.current?.currentTime ?? null,
    );
    return () => playbackService.registerEmbedPosition(null);
  }, []);

  // `startTime` is where the audio was when switching to video for the
  // same track, and 0 for any other track (it used to carry the previous
  // track's position over). Captured once per video: recomputing the
  // source makes the embed reload.
  const source = useMemo(
    () => ({
      src: video.videoId,
      engine: { youtube: { start: Math.floor(startTime) } },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [video.videoId],
  );

  return (
    <VideoPlayer>
      <VideoSkin className={classes.skin}>
        <YouTubeVideo
          mediaRef={mediaRef}
          autoplay
          loop={loop}
          source={source}
          onEnded={playbackService.handleEmbedEnded}
        />
      </VideoSkin>
    </VideoPlayer>
  );
};

const ButtonClose = memo(() => {
  const setPlayerMode = useSetPlayerMode();

  return (
    <CloseButton
      size="md"
      className={`${classes.buttonClose} ${classes.button}`}
      // Resumes the audio at the embed's position.
      onClick={() => setPlayerMode("audio")}
      title="Close"
    />
  );
});

const ButtonHide = memo(() => {
  const setVideoIframeVisibility = useSetVideoIframeVisibility();

  return (
    <ActionIcon
      className={`${classes.buttonHide} ${classes.button}`}
      title="Hide"
      onClick={() => setVideoIframeVisibility(false)}
    >
      <IconChevronRight />
    </ActionIcon>
  );
});

const ButtonInformation = memo(() => {
  const [opened, { open, close }] = useDisclosure(false);

  return (
    <>
      <Tooltip label="Information" position="left">
        <ActionIcon
          className={`${classes.buttonInfo} ${classes.button}`}
          onClick={open}
        >
          <IconInfoCircle />
        </ActionIcon>
      </Tooltip>
      <ModalVideoIframeInformation opened={opened} onClose={close} />
    </>
  );
});
