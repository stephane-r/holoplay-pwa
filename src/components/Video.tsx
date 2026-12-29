import { Box, Flex, LoadingOverlay, Text, UnstyledButton } from "@mantine/core";
import { type FC, memo } from "react";

import { usePlayVideo } from "../hooks/usePlayVideo";
import { usePlayerVideo } from "../providers/Player";
import { useSettings } from "../providers/Settings";
import { playbackService } from "../services/playback";
import type { Video as VideoType } from "../types/interfaces/Video";
import { displayTimeBySeconds } from "../utils/displayTimeBySeconds";
import { getThumbnailQuality } from "../utils/formatData";
import { Equalizer } from "./Equalizer";
import { Image } from "./Image";
import classes from "./Video.module.css";

interface VideoProps {
  video: VideoType;
  withThumbnail?: boolean;
  queue?: VideoType[];
}

export const Video: FC<VideoProps> = memo(
  ({ video, withThumbnail = true, queue }) => {
    const { video: playedVideo } = usePlayerVideo();
    const { handlePlay, loading } = usePlayVideo(video.videoId);
    const { currentInstance } = useSettings();

    const imageSrc =
      video.thumbnail ?? getThumbnailQuality(video.videoThumbnails, "medium");

    const isPlaying = playedVideo?.videoId === video.videoId;

    const handleClick = () => {
      // Clicking the playing row toggles play/pause (it used to only ever
      // pause).
      if (isPlaying) {
        playbackService.togglePlayPause();
      } else {
        handlePlay(video.videoId, queue);
      }
    };

    return (
      <UnstyledButton
        onClick={() => handleClick()}
        style={{ width: "100%", maxWidth: "100%" }}
      >
        <Flex
          align="center"
          gap="md"
          p="xs"
          className={classes.container}
          data-playing={isPlaying || undefined}
        >
          <LoadingOverlay visible={loading} />
          {withThumbnail ? (
            <VideoThumbnail
              src={imageSrc}
              domain={currentInstance?.uri}
              title={video.title}
            />
          ) : null}
          <Box style={{ flex: 1, minWidth: 0 }}>
            <Text size="sm" fw={isPlaying ? 700 : 500} lineClamp={1}>
              {video.title}
            </Text>
            {video.author ? (
              <Text size="xs" c="dimmed" lineClamp={1}>
                {video.author}
              </Text>
            ) : null}
          </Box>
          {isPlaying ? <Equalizer /> : null}
          {video.lengthSeconds ? (
            <Text size="xs" c="dimmed" style={{ flexShrink: 0 }}>
              {displayTimeBySeconds(video.lengthSeconds)}
            </Text>
          ) : null}
        </Flex>
      </UnstyledButton>
    );
  },
);

interface VideoThumbnailProps {
  src: string;
  title: string;
  domain?: string;
}

const VideoThumbnail: FC<VideoThumbnailProps> = memo(
  ({ src, title, domain = "" }) => {
    const domainUrl = src.startsWith("https") ? "" : domain;

    return (
      <Box className={classes.thumbnail}>
        <Image
          src={`${domainUrl}${src}`}
          title={title}
          className={classes.image}
        />
      </Box>
    );
  },
);
