import { Flex, Space, Title } from "@mantine/core";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { FeaturedGenreList, MoodList } from "../components/Genre";
import { LinkSeeAll } from "../components/LinkSeeAll";
import { PageHeader } from "../components/PageHeader";
import { Popular } from "../components/Popular";
import { RecentFavorites } from "../components/RecentFavorites";
import { RecentlyPlay } from "../components/RecentlyPlay";
import { ResumePlayback } from "../components/ResumePlayback";
import { Trending } from "../components/Trending";
import { useVideoShareListener } from "../hooks/useVideoShareListener";

export const DashboardPage = memo(() => {
  const { t } = useTranslation();

  useVideoShareListener();

  return (
    <div>
      <PageHeader title={t("page.dashboard.title")} />
      <Space h={20} />
      <ResumePlayback />
      <MoodList />
      <Space h={40} />
      <FeaturedGenreList />
      <Space h={60} />
      <RecentlyPlay />
      <Space h={60} />
      <RecentFavorites />
      <Space h={60} />
      <Flex align="baseline" gap={12}>
        <Title order={2}>{t("page.trending.title")}</Title>
        <LinkSeeAll to="/trending" />
      </Flex>
      <Space h="lg" />
      <Trending horizontal />
      <Space h={60} />
      <Flex align="baseline" gap={12}>
        <Title order={2}>{t("page.most-populars.title")}</Title>
        <LinkSeeAll to="/most-popular" />
      </Flex>
      <Space h="lg" />
      <Popular horizontal />
    </div>
  );
});
