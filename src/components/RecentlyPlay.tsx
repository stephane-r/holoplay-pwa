import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useHistory } from "../providers/History";
import { uniqueVideos } from "../utils/history";
import { DashboardSection } from "./DashboardSection";
import { HorizontalGridList } from "./HorizontalGridList";

export const RecentlyPlay = memo(() => {
  const videos = uniqueVideos(useHistory());
  const { t } = useTranslation();

  if (!videos.length) return null;

  return (
    <DashboardSection title={t("recently.play.title")} seeAll="/history">
      <HorizontalGridList data={videos.slice(0, 10)} label="Recently play" />
    </DashboardSection>
  );
});
