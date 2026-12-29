import { Tabs } from "@mantine/core";
import { IconHeart } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useFavorite } from "../providers/Favorite";
import type { CardVideo } from "../types/interfaces/Card";
import { isPlainVideo } from "../utils/card";
import { CardList } from "./CardList";
import { ButtonExploreGenres, EmptyState } from "./EmptyState";
import pillClasses from "./Pill.module.css";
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

  const videos = data.filter(isPlainVideo);
  const livestream = data.filter((card) => isLiveStream(card as CardVideo));
  const playlists = data.filter((card) => card.type === "playlist");
  const channels = data.filter((card) => card.type === "channel");

  return (
    <Tabs
      defaultValue="all"
      variant="unstyled"
      classNames={{ list: pillClasses.row, tab: pillClasses.pill }}
    >
      <Tabs.List>
        <Tabs.Tab value="all">
          {t("favorite.tab.all")} ({data.length})
        </Tabs.Tab>
        <Tabs.Tab value="videos">
          {t("favorite.tab.videos")} ({videos.length})
        </Tabs.Tab>
        <Tabs.Tab value="livestream">
          {t("favorite.tab.livestreams")} ({livestream.length})
        </Tabs.Tab>
        <Tabs.Tab value="playlists">
          {t("favorite.tab.playlists")} ({playlists.length})
        </Tabs.Tab>
        <Tabs.Tab value="channels">
          {t("favorite.tab.channels")} ({channels.length})
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="all">
        <CardList label={t("favorite.list.all.label")} data={data} />
      </Tabs.Panel>
      <Tabs.Panel value="videos">
        {!videos.length ? (
          <Empty />
        ) : (
          <CardList label={t("favorite.list.videos.label")} data={videos} />
        )}
      </Tabs.Panel>
      <Tabs.Panel value="livestream">
        {!livestream.length ? (
          <Empty />
        ) : (
          <CardList
            label={t("favorite.list.livestreams.label")}
            data={livestream}
          />
        )}
      </Tabs.Panel>
      <Tabs.Panel value="playlists">
        {!playlists.length ? (
          <Empty />
        ) : (
          <CardList
            label={t("favorite.list.playlists.label")}
            data={playlists}
          />
        )}
      </Tabs.Panel>
      <Tabs.Panel value="channels">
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
