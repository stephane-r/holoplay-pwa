import { Loader, Text, UnstyledButton } from "@mantine/core";
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from "@tabler/icons-react";
import { type FC, type ReactNode, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayVideo } from "../hooks/usePlayVideo";
import { usePlayerState, usePlayerVideo } from "../providers/Player";
import { useSettings } from "../providers/Settings";
import { type PlaylistId, playbackService } from "../services/playback";
import type { CardVideo } from "../types/interfaces/Card";
import type { Video } from "../types/interfaces/Video";
import { resolveImageUrl } from "../utils/cardImages";
import { displayTimeBySeconds } from "../utils/displayTimeBySeconds";
import { getThumbnailQuality } from "../utils/formatData";
import { CardMenu } from "./CardMenu";
import { Equalizer } from "./Equalizer";
import { Image } from "./Image";
import classes from "./TrackRow.module.css";
import { isLiveStream } from "./VideoCard";

export interface TrackRowProps {
  video: CardVideo;
  index: number;
  queue: CardVideo[];
  playlistId?: PlaylistId;
  // What the row is dragged by, when it can be.
  handle?: ReactNode;
  // The copy following the pointer.
  dragged?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

// A video of a playlist. The whole row plays it: its button covers the row,
// under the handle and the menu.
export const TrackRow: FC<TrackRowProps> = memo(
  ({
    video,
    index,
    queue,
    playlistId,
    handle,
    dragged,
    onMoveUp,
    onMoveDown,
  }) => {
    const { handlePlay, loading } = usePlayVideo(video.videoId);
    const { video: currentVideo } = usePlayerVideo();
    const { currentInstance } = useSettings();
    const { t } = useTranslation();

    const isCurrent = currentVideo?.videoId === video.videoId;
    const isLive = isLiveStream(video);
    const duration = isLive
      ? t("live")
      : displayTimeBySeconds(video.lengthSeconds);
    const image =
      video.thumbnail ??
      getThumbnailQuality(video.videoThumbnails ?? [], "medium");

    return (
      <div
        className={classes.row}
        data-current={isCurrent || undefined}
        data-dragged={dragged || undefined}
      >
        {isCurrent ? (
          <CurrentButton title={video.title} />
        ) : (
          <UnstyledButton
            className={classes.play}
            aria-label={`${t("button.play")} ${video.title}`}
            onClick={() =>
              handlePlay(
                video.videoId,
                queue as unknown as Video[],
                undefined,
                playlistId,
              )
            }
          />
        )}
        {handle ? <div className={classes.handle}>{handle}</div> : null}
        <span
          className={classes.lead}
          data-busy={isCurrent || loading || undefined}
          aria-hidden
        >
          {loading ? (
            <Loader size={16} />
          ) : isCurrent ? (
            <CurrentIcon />
          ) : (
            <>
              <span className={classes.number}>{index + 1}</span>
              <IconPlayerPlayFilled size={16} className={classes.hoverIcon} />
            </>
          )}
        </span>
        <span className={classes.thumbnail}>
          <Image
            src={resolveImageUrl(image, currentInstance?.uri ?? "")}
            alt=""
            className={classes.image}
            loading="lazy"
          />
        </span>
        <span className={classes.text}>
          <Text span className={classes.title} title={video.title}>
            {video.title}
          </Text>
          <Text span className={classes.subtitle}>
            {[video.author, duration].filter(Boolean).join(" · ")}
          </Text>
        </span>
        <Text span className={classes.author}>
          {video.author}
        </Text>
        <Text span className={classes.duration}>
          {duration}
        </Text>
        <div className={classes.menu}>
          <CardMenu card={video} onMoveUp={onMoveUp} onMoveDown={onMoveDown} />
        </div>
      </div>
    );
  },
);

// Apart, so that only the current row follows the playback state.
const CurrentButton = memo(({ title }: { title: string }) => {
  const { paused } = usePlayerState();
  const { t } = useTranslation();

  return (
    <UnstyledButton
      className={classes.play}
      aria-label={`${t(paused ? "button.play" : "button.pause")} ${title}`}
      aria-current="true"
      onClick={playbackService.togglePlayPause}
    />
  );
});

const CurrentIcon = memo(() => {
  const { paused } = usePlayerState();
  const Icon = paused ? IconPlayerPlayFilled : IconPlayerPauseFilled;

  return (
    <>
      <span className={classes.number}>
        <Equalizer />
      </span>
      <Icon size={16} className={classes.hoverIcon} />
    </>
  );
});
