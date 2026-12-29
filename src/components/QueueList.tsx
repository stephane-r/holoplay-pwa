import { LoadingOverlay, Text, UnstyledButton } from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import { type FC, type ReactNode, memo, useMemo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayVideo } from "../hooks/usePlayVideo";
import { useSettings } from "../providers/Settings";
import { playbackService } from "../services/playback";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import type { Video } from "../types/interfaces/Video";
import { resolveImageUrl } from "../utils/cardImages";
import { displayTimeBySeconds } from "../utils/displayTimeBySeconds";
import { getThumbnailQuality } from "../utils/formatData";
import { getTrackIds } from "../utils/trackIds";
import { Equalizer } from "./Equalizer";
import { Image } from "./Image";
import classes from "./QueueList.module.css";
import { SortableItem, SortableList } from "./SortableList";

// What plays now and next: videos can be moved and removed.
export const QueueList = memo(() => {
  const { queue, currentVideoId } = usePlaybackService();
  const { t } = useTranslation();
  const ids = useMemo(() => getTrackIds(queue), [queue]);

  return (
    <SortableList
      ids={ids}
      getTitle={(index) => queue[index]?.title ?? ""}
      onMove={playbackService.moveInQueue}
    >
      <div role="list" aria-label={t("player.queue")}>
        {queue.map((video, index) => (
          <div key={ids[index]} role="listitem">
            <SortableItem id={ids[index]} title={video.title}>
              {(handle, isDragging) => (
                <QueueRow
                  video={video}
                  index={index}
                  isCurrent={video.videoId === currentVideoId}
                  isDragging={isDragging}
                  handle={handle}
                />
              )}
            </SortableItem>
          </div>
        ))}
      </div>
    </SortableList>
  );
});

interface QueueRowProps {
  video: Video;
  index: number;
  isCurrent: boolean;
  isDragging: boolean;
  handle: ReactNode;
}

// The whole row plays the video: its button covers it, under the actions.
const QueueRow: FC<QueueRowProps> = ({
  video,
  index,
  isCurrent,
  isDragging,
  handle,
}) => {
  const { handlePlay, loading } = usePlayVideo(video.videoId);
  const { currentInstance } = useSettings();
  const { t } = useTranslation();

  const image =
    video.thumbnail ?? getThumbnailQuality(video.videoThumbnails, "medium");

  return (
    <div
      className={classes.row}
      data-playing={isCurrent || undefined}
      data-dragging={isDragging || undefined}
    >
      <UnstyledButton
        className={classes.play}
        aria-label={video.title}
        aria-current={isCurrent || undefined}
        onClick={() =>
          isCurrent
            ? playbackService.togglePlayPause()
            : handlePlay(video.videoId)
        }
      />
      <LoadingOverlay visible={loading} />
      <span className={classes.thumbnail}>
        <Image
          src={resolveImageUrl(image, currentInstance?.uri ?? "")}
          alt=""
          className={classes.image}
          loading="lazy"
        />
      </span>
      <span className={classes.text}>
        <Text span size="sm" fw={isCurrent ? 700 : 500} lineClamp={1}>
          {video.title}
        </Text>
        {video.author ? (
          <Text span size="xs" c="dimmed" lineClamp={1}>
            {video.author}
          </Text>
        ) : null}
      </span>
      {isCurrent ? <Equalizer /> : null}
      {video.lengthSeconds ? (
        <Text span size="xs" c="dimmed" className={classes.duration}>
          {displayTimeBySeconds(video.lengthSeconds)}
        </Text>
      ) : null}
      <div className={classes.actions}>
        {isCurrent ? null : (
          <UnstyledButton
            className={classes.remove}
            aria-label={t("player.queue.remove", { title: video.title })}
            onClick={() => playbackService.removeFromQueue(index)}
          >
            <IconX size={16} />
          </UnstyledButton>
        )}
        {handle}
      </div>
    </div>
  );
};
