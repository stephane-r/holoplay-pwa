import type { FC } from "react";
import { useTranslation } from "react-i18next";

import type { Video } from "../types/interfaces/Video";
import { displayTimeBySeconds } from "../utils/displayTimeBySeconds";
import classes from "./DurationBadge.module.css";
import { isLiveStream } from "./VideoCard";

interface DurationBadgeProps {
  video: Pick<Video, "type" | "liveNow" | "lengthSeconds">;
}

// Over a list's thumbnail (which has to be positioned): how long the video
// is, or that it's a live.
export const DurationBadge: FC<DurationBadgeProps> = ({ video }) => {
  const { t } = useTranslation();
  const isLive = isLiveStream(video);
  const text = isLive ? t("live") : displayTimeBySeconds(video.lengthSeconds);

  return text ? (
    <span className={classes.badge} data-live={isLive || undefined}>
      {text}
    </span>
  ) : null;
};
