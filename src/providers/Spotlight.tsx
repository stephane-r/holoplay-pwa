import {
  Spotlight,
  type SpotlightActionData,
  type SpotlightActionGroupData,
} from "@mantine/spotlight";
import "@mantine/spotlight/styles.css";
import { IconSearch } from "@tabler/icons-react";
import { type ReactNode, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import cardClasses from "../components/Card.module.css";
import { Image } from "../components/Image";
import { PlaylistThumbnail } from "../components/PlaylistThumbnail";
import { NAVIGATION_ITEMS } from "../config/navigationItems";
import { database } from "../services/database";
import { playbackService } from "../services/playback";
import type { Video } from "../types/interfaces/Video";
import { isPlainVideo } from "../utils/card";
import { resolveImageUrl } from "../utils/cardImages";
import { getThumbnailQuality } from "../utils/formatData";
import { includesText } from "../utils/includesText";
import { getPlaylistIdentity } from "../utils/playlistIdentity";
import { useFavorite } from "./Favorite";
import { useStableNavigate } from "./Navigate";
import { usePlaylists } from "./Playlist";
import { useSearchValues, useSetSearchValues } from "./Search";
import { useSettings } from "./Settings";
import classes from "./Spotlight.module.css";

// Of playlists and of favorites, so that neither hides the rest.
const MAX_RESULTS = 5;

// "search:eminem" (any case) only offers to search for "eminem".
const SEARCH_PREFIX = /^\s*search:\s*/i;

const Thumbnail = ({ children }: { children: ReactNode }) => (
  <span className={classes.thumbnail}>{children}</span>
);

// Pages, then what matches in the playlists and favorites, and a search on
// the instance for anything else.
export const SpotlightProvider = () => {
  const navigate = useStableNavigate();
  const setSearchValues = useSetSearchValues();
  const searchValues = useSearchValues();
  const playlists = usePlaylists();
  const { cards } = useFavorite();
  const { currentInstance } = useSettings();
  const { t } = useTranslation();
  const [query, setQuery] = useState("");

  const actions = useMemo(() => {
    const onlySearch = SEARCH_PREFIX.test(query);
    const term = query.replace(SEARCH_PREFIX, "").trim();
    const matches = (text: string | undefined) =>
      !onlySearch && includesText(text ?? "", term);

    const groups: SpotlightActionGroupData[] = [
      {
        group: t("spotlight.group.pages"),
        actions: NAVIGATION_ITEMS.map(
          ({ id, icon: Icon, translationKey, activePath }) => ({
            id,
            label: t(translationKey),
            leftSection: <Icon size={18} stroke={1.5} />,
            onClick: () => navigate(activePath),
          }),
        ).filter(({ label }) => matches(label)),
      },
    ];

    // Everything matches an empty query: only pages then.
    if (!term) return groups;

    const favorites = cards.filter(isPlainVideo);

    groups.push(
      {
        group: t("navigation.my-playlists"),
        actions: playlists
          .filter(({ title }) => matches(title))
          .slice(0, MAX_RESULTS)
          .flatMap((playlist): SpotlightActionData[] => {
            const identity = getPlaylistIdentity(playlist);
            if (!identity) return [];
            return [
              {
                id: `playlist-${identity.id}`,
                label: playlist.title,
                description: t("card.videos", { count: playlist.videoCount }),
                leftSection: (
                  <Thumbnail>
                    <PlaylistThumbnail playlist={playlist} />
                  </Thumbnail>
                ),
                onClick: () => navigate(`/playlists/${identity.id}`),
              },
            ];
          }),
      },
      {
        group: t("spotlight.group.favorites"),
        actions: favorites
          .filter(({ title, author }) => matches(title) || matches(author))
          .slice(0, MAX_RESULTS)
          .map((video) => ({
            id: `favorite-${video.videoId}`,
            label: video.title,
            description: video.author,
            leftSection: (
              <Thumbnail>
                <Image
                  src={resolveImageUrl(
                    video.thumbnail ??
                      getThumbnailQuality(
                        (video.videoThumbnails ??
                          []) as Video["videoThumbnails"],
                        "medium",
                      ),
                    currentInstance?.uri ?? "",
                  )}
                  alt=""
                  className={cardClasses.image}
                />
              </Thumbnail>
            ),
            onClick: () => {
              playbackService.play(
                video.videoId,
                favorites as unknown as Video[],
              );
            },
          })),
      },
      {
        group: t("navigation.search"),
        actions: [
          {
            id: "search-term",
            label: t("spotlight.search.term", { term }),
            leftSection: <IconSearch size={18} stroke={1.5} />,
            onClick: () => {
              setSearchValues({ ...searchValues, q: term });
              database.addSearchTerm(term);
            },
          },
        ],
      },
    );

    return groups;
  }, [
    query,
    t,
    navigate,
    playlists,
    cards,
    currentInstance,
    searchValues,
    setSearchValues,
  ]);

  return (
    <Spotlight
      actions={actions.filter((group) => group.actions.length > 0)}
      query={query}
      onQueryChange={setQuery}
      // Already filtered above, by group.
      filter={(_, items) => items}
      scrollable
      maxHeight="min(60vh, 520px)"
      searchProps={{
        leftSection: <IconSearch size={18} />,
        placeholder: t("spotlight.placeholder"),
      }}
      shortcut="mod + k"
      nothingFound={t("spotlight.nothing.found")}
    />
  );
};
