import { Stack } from "@mantine/core";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { DashboardSection } from "../components/DashboardSection";
import { FeaturedGenreList, MoodList } from "../components/Genre";
import { PageHeader } from "../components/PageHeader";
import { Popular } from "../components/Popular";
import { RecentFavorites } from "../components/RecentFavorites";
import { RecentlyPlay } from "../components/RecentlyPlay";
import { ResumePlayback } from "../components/ResumePlayback";
import { Trending } from "../components/Trending";
import { useVideoShareListener } from "../hooks/useVideoShareListener";
import { getGreetingKey } from "../utils/getGreetingKey";

export const DashboardPage = memo(() => {
  const { t } = useTranslation();

  useVideoShareListener();

  return (
    <div>
      <PageHeader title={t(getGreetingKey(new Date().getHours()))} />
      <Stack gap={48}>
        <ResumePlayback />
        <MoodList />
        <FeaturedGenreList />
        <RecentlyPlay />
        <RecentFavorites />
        <DashboardSection title={t("page.trending.title")} seeAll="/trending">
          <Trending horizontal />
        </DashboardSection>
        <DashboardSection
          title={t("page.most-populars.title")}
          seeAll="/most-popular"
        >
          <Popular horizontal />
        </DashboardSection>
      </Stack>
    </div>
  );
});
