import { Tabs } from "@mantine/core";
import {
  IconHeart,
  IconPlayerRecord,
  IconPlaylist,
  IconUser,
  IconVideo,
} from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useFavorite } from "../providers/Favorite";
import type { CardVideo } from "../types/interfaces/Card";
import { CardList } from "./CardList";
import { ButtonExploreGenres, EmptyState } from "./EmptyState";
import { isLiveStream } from "./VideoCard";

export const FavoritePlaylist = memo(() => {
  const favorite = useFavorite();
  const { t } = useTranslation();

  const data = favorite.cards;

  if (!data.length) {
    return (
      <EmptyState
        icon={IconHeart}
        title={t("favorite.empty.title")}
        message={t("favorite.empty.message")}
        action={<ButtonExploreGenres />}
      />
    );
  }

  const videos = data.filter(
    (card) =>
      (card.type === "video" || card.type === "scheduled") &&
      card.lengthSeconds > 0,
  );
  const livestream = data.filter((card) => isLiveStream(card as CardVideo));
  const playlists = data.filter((card) => card.type === "playlist");
  const channels = data.filter((card) => card.type === "channel");

  return (
    <Tabs defaultValue="all">
      <Tabs.List mb="lg">
        <Tabs.Tab value="all" leftSection={<IconHeart size={18} />}>
          {t("favorite.tab.all")}
        </Tabs.Tab>
        <Tabs.Tab value="videos" leftSection={<IconVideo size={18} />}>
          {t("favorite.tab.videos")} ({videos.length})
        </Tabs.Tab>
        <Tabs.Tab
          value="livestream"
          leftSection={<IconPlayerRecord size={18} />}
        >
          {t("favorite.tab.livestreams")} ({livestream.length})
        </Tabs.Tab>
        <Tabs.Tab value="playlists" leftSection={<IconPlaylist size={18} />}>
          {t("favorite.tab.playlists")} ({playlists.length})
        </Tabs.Tab>
        <Tabs.Tab value="channels" leftSection={<IconUser size={18} />}>
          {t("favorite.tab.channels")} ({channels.length})
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="all" pt="xs">
        <CardList label={t("favorite.list.all.label")} data={data} />
      </Tabs.Panel>
      <Tabs.Panel value="videos" pt="xs">
        {!videos.length ? (
          <Empty />
        ) : (
          <CardList label={t("favorite.list.videos.label")} data={videos} />
        )}
      </Tabs.Panel>
      <Tabs.Panel value="livestream" pt="xs">
        {!livestream.length ? (
          <Empty />
        ) : (
          <CardList
            label={t("favorite.list.livestreams.label")}
            data={livestream}
          />
        )}
      </Tabs.Panel>
      <Tabs.Panel value="playlists" pt="xs">
        {!playlists.length ? (
          <Empty />
        ) : (
          <CardList
            label={t("favorite.list.playlists.label")}
            data={playlists}
          />
        )}
      </Tabs.Panel>
      <Tabs.Panel value="channels" pt="xs">
        {!channels.length ? (
          <Empty />
        ) : (
          <CardList label={t("favorite.list.channels.label")} data={channels} />
        )}
      </Tabs.Panel>
    </Tabs>
  );
});

const Empty = memo(() => {
  const { t } = useTranslation();

  return <EmptyState icon={IconHeart} title={t("favorite.tab.empty")} />;
});
