import { ActionIcon, Text, Title } from "@mantine/core";
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from "@tabler/icons-react";
import { type CSSProperties, memo, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlayVideo } from "../hooks/usePlayVideo";
import { useHistory } from "../providers/History";
import { usePlayerState, usePlayerTime } from "../providers/Player";
import { useSettings } from "../providers/Settings";
import { playbackService } from "../services/playback";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import type { CardVideo } from "../types/interfaces/Card";
import { extractMainColor } from "../utils/colorExtractor";
import { formatDuration } from "../utils/formatDuration";
import { getPlayerBackground } from "../utils/playerColor";
import { getResumePosition } from "../utils/resumePosition";
import { Image } from "./Image";
import surfaceClasses from "./PlayerSurface.module.css";
import classes from "./ResumePlayback.module.css";

// Offers to pick up the last video where it stopped. Only when nothing is
// loaded in the player on arrival; it then stays in place, on that same
// video, so that starting something doesn't shift the whole page.
export const ResumePlayback = memo(() => {
  const history = useHistory();
  const { currentVideoId, loadingVideoId } = usePlaybackService();
  const [idleOnArrival] = useState(!currentVideoId && !loadingVideoId);
  const [video, setVideo] = useState<CardVideo | null>(null);

  // The history is read asynchronously when the app opens.
  if (
    idleOnArrival &&
    !video &&
    history.length &&
    !currentVideoId &&
    !loadingVideoId
  ) {
    setVideo(history[0]);
  }

  return video ? <ResumeCard video={video} /> : null;
});

const ResumeCard = memo(({ video }: { video: CardVideo }) => {
  const { t } = useTranslation();
  const { currentInstance } = useSettings();
  const { currentVideoId } = usePlaybackService();
  const { paused } = usePlayerState();
  const { handlePlay, loading } = usePlayVideo(video.videoId);
  const [saved] = useState(() => getResumePosition(video.videoId));
  const [color, setColor] = useState<string | null>(null);

  const isCurrent = currentVideoId === video.videoId;
  const isPlaying = isCurrent && !paused;
  const thumbnail = video.thumbnail.startsWith("/")
    ? `${currentInstance?.uri ?? ""}${video.thumbnail}`
    : video.thumbnail;

  useEffect(() => {
    let cancelled = false;
    extractMainColor(video.videoId, thumbnail).then((mainColor) => {
      if (!cancelled) setColor(mainColor);
    });
    return () => {
      cancelled = true;
    };
  }, [video.videoId, thumbnail]);

  const handleClick = () => {
    if (isCurrent) {
      playbackService.togglePlayPause();
      return;
    }
    handlePlay(video.videoId, undefined, saved?.position);
  };

  return (
    <section
      className={`${surfaceClasses.surface} ${classes.card}`}
      style={{ "--player-bg": getPlayerBackground(color) } as CSSProperties}
      aria-label={t(saved ? "resume.title" : "resume.again")}
      data-testid="resume-playback"
    >
      <div className={classes.artwork}>
        <Image
          // Larger than the one of the cards; its black bars are cropped.
          src={thumbnail.replace("/mqdefault.", "/hqdefault.")}
          alt=""
          className={classes.image}
        />
      </div>
      <div className={classes.content}>
        <Text size="sm" c="dimmed">
          {t(saved ? "resume.title" : "resume.again")}
        </Text>
        <Title order={2} className={classes.title} lineClamp={2}>
          {video.title}
        </Title>
        {video.author ? <Text c="dimmed">{video.author}</Text> : null}
        <div className={classes.controls}>
          <ActionIcon
            size={56}
            radius="xl"
            variant="white"
            c="dark"
            loading={loading}
            onClick={handleClick}
            aria-label={t(isPlaying ? "button.pause" : "button.play")}
          >
            {isPlaying ? (
              <IconPlayerPauseFilled size={24} />
            ) : (
              <IconPlayerPlayFilled size={24} />
            )}
          </ActionIcon>
          {isCurrent ? (
            <LiveProgress fallback={saved} />
          ) : saved ? (
            <Progress position={saved.position} duration={saved.duration} />
          ) : null}
        </div>
      </div>
    </section>
  );
});

interface ProgressProps {
  position: number;
  duration: number;
}

const Progress = memo(({ position, duration }: ProgressProps) => {
  const { t, i18n } = useTranslation();

  return (
    <div className={classes.progress}>
      <div className={classes.track}>
        <div
          className={classes.bar}
          style={{ width: `${(100 * position) / duration}%` }}
        />
      </div>
      <Text size="sm" c="dimmed" mt={6}>
        {t("resume.remaining", {
          time: formatDuration(duration - position, i18n.language),
        })}
      </Text>
    </div>
  );
});

// Apart, as the time changes several times a second.
const LiveProgress = memo(
  ({ fallback }: { fallback: ProgressProps | null }) => {
    const { currentTime, audioDuration } = usePlayerTime();

    if (currentTime !== null && audioDuration !== null) {
      return <Progress position={currentTime} duration={audioDuration} />;
    }
    return fallback ? <Progress {...fallback} /> : null;
  },
);
