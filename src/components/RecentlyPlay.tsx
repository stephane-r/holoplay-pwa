import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useHistory } from "../providers/History";
import { DashboardSection } from "./DashboardSection";
import { HorizontalGridList } from "./HorizontalGridList";

export const RecentlyPlay = memo(() => {
  const history = useHistory();
  const { t } = useTranslation();

  // The history has one entry per play: only keep each video's latest.
  const videos = history.filter(
    ({ videoId }, index) =>
      history.findIndex((video) => video.videoId === videoId) === index,
  );

  if (!videos.length) return null;

  return (
    <DashboardSection title={t("recently.play.title")} seeAll="/history">
      <HorizontalGridList data={videos.slice(0, 10)} label="Recently play" />
    </DashboardSection>
  );
});
