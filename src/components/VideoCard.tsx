import { LoadingOverlay, Text, UnstyledButton } from "@mantine/core";
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayVideo } from "../hooks/usePlayVideo";
import { usePlayerState, usePlayerVideo } from "../providers/Player";
import { type PlaylistId, playbackService } from "../services/playback";
import type { CardVideo } from "../types/interfaces/Card";
import type { Video } from "../types/interfaces/Video";
import { resolveImageUrl } from "../utils/cardImages";
import { displayTimeBySeconds } from "../utils/displayTimeBySeconds";
import {
  displayPublishedDate,
  displayViewCount,
} from "../utils/displayVideoMetadata";
import { getThumbnailQuality } from "../utils/formatData";
import classes from "./Card.module.css";
import { CardMenu } from "./CardMenu";
import { Image } from "./Image";

interface VideoCardProps {
  video: CardVideo;
  currentInstanceUri: string;
  queue?: Video[];
  // The playlist `queue` comes from, if any.
  playlistId?: PlaylistId;
}

export const isLiveStream = (
  video: Pick<Video, "type" | "liveNow" | "lengthSeconds">,
) => video.type === "livestream" || video.liveNow || video.lengthSeconds === 0;

export const VideoCard: FC<VideoCardProps> = memo(
  ({ video, currentInstanceUri, queue, playlistId }) => {
    const { handlePlay, loading } = usePlayVideo(video.videoId);
    const { video: currentVideo } = usePlayerVideo();
    const { t, i18n } = useTranslation();

    const isCurrent = currentVideo?.videoId === video.videoId;
    const metadata = [
      video.viewCount ? displayViewCount(video.viewCount, i18n.language) : null,
      video.published
        ? displayPublishedDate(video.published, i18n.language)
        : null,
    ]
      .filter(Boolean)
      .join(" - ");
    const image =
      video.thumbnail ??
      getThumbnailQuality(video.videoThumbnails ?? [], "maxresdefault");

    return (
      <div className={classes.card}>
        <UnstyledButton
          className={classes.playButton}
          onClick={() =>
            isCurrent
              ? playbackService.togglePlayPause()
              : handlePlay(video.videoId, queue, undefined, playlistId)
          }
        >
          <span className={classes.cover}>
            <Image
              src={resolveImageUrl(image, currentInstanceUri)}
              alt=""
              className={classes.image}
              loading="lazy"
            />
            {isLiveStream(video) ? (
              <span className={classes.badge} data-live>
                {t("live")}
              </span>
            ) : (
              <span className={classes.badge}>
                {displayTimeBySeconds(video.lengthSeconds)}
              </span>
            )}
            {isCurrent ? (
              <CurrentIcon title={video.title} />
            ) : (
              <PlayIcon title={video.title} />
            )}
            <LoadingOverlay visible={loading} />
          </span>
        </UnstyledButton>
        <div className={classes.details}>
          <Text
            lineClamp={2}
            className={classes.title}
            data-current={isCurrent}
            title={video.title}
          >
            {video.title}
          </Text>
          {video.author ? (
            <Text size="sm" c="dimmed" truncate>
              {video.author}
            </Text>
          ) : null}
          <div className={classes.footer}>
            <Text size="xs" c="dimmed">
              {metadata}
            </Text>
            <div className={classes.menu}>
              <CardMenu card={video} />
            </div>
          </div>
        </div>
      </div>
    );
  },
);

interface IconProps {
  title: string;
}

// The icons name the button they are in: "Play <title>".
const PlayIcon = memo(({ title }: IconProps) => {
  const { t } = useTranslation();

  return (
    <span
      className={classes.playIcon}
      role="img"
      aria-label={`${t("button.play")} ${title}`}
    >
      <IconPlayerPlayFilled size={16} />
    </span>
  );
});

// Apart, so that only the current card follows the playback state.
const CurrentIcon = memo(({ title }: IconProps) => {
  const { paused } = usePlayerState();
  const { t } = useTranslation();

  if (paused) return <PlayIcon title={title} />;

  return (
    <span
      className={classes.playIcon}
      role="img"
      aria-label={`${t("button.pause")} ${title}`}
    >
      <IconPlayerPauseFilled size={16} />
    </span>
  );
});
