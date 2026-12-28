import {
  Spotlight,
  type SpotlightActionData,
  type SpotlightFilterFunction,
} from "@mantine/spotlight";
import "@mantine/spotlight/styles.css";
import {
  IconHeart,
  IconHistory,
  IconHome2,
  IconMusic,
  IconSearch,
  IconTrendingUp,
  IconUsers,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useStableNavigate } from "./Navigate";
import { useSearchValues, useSetSearchValues } from "./Search";

// "search:eminem" (any case) narrows the list to the Search action and
// searches for "eminem" when it's picked.
const SEARCH_PREFIX = /^\s*search:\s*/i;

const getSearchTerm = (query: string) =>
  SEARCH_PREFIX.test(query) ? query.replace(SEARCH_PREFIX, "").trim() : null;

export const SpotlightProvider = () => {
  const navigate = useStableNavigate();
  const setSearchValues = useSetSearchValues();
  const searchValues = useSearchValues();
  const { t } = useTranslation("translation", { keyPrefix: "spotlight" });
  // Controlled so the Search action can read the term typed after
  // "search:" — previously captured by calling setState inside `filter`,
  // i.e. during Spotlight's render.
  const [query, setQuery] = useState("");
  const searchTerm = getSearchTerm(query);

  const actions: SpotlightActionData[] = useMemo(
    () => [
      {
        id: "dashboard",
        label: t("dashboard.label"),
        description: t("dashboard.description"),
        leftSection: <IconHome2 size={18} />,
        onClick: () => navigate("/"),
      },
      {
        id: "search",
        label: t("search.label"),
        description: t("search.description"),
        leftSection: <IconSearch size={18} />,
        onClick: () => {
          if (searchTerm) {
            setSearchValues({ ...searchValues, q: searchTerm });
          } else {
            navigate("/search");
          }
        },
      },
      {
        id: "trending",
        label: t("trending.label"),
        description: t("trending.description"),
        leftSection: <IconTrendingUp size={18} />,
        onClick: () => navigate("/trending"),
      },
      {
        id: "most-popular",
        label: t("popular.label"),
        description: t("popular.description"),
        leftSection: <IconUsers size={18} />,
        onClick: () => navigate("/most-popular"),
      },
      {
        id: "favorites",
        label: t("favorites.label"),
        description: t("favorites.description"),
        leftSection: <IconHeart size={18} />,
        onClick: () => navigate("/favorites"),
      },
      {
        id: "playlists",
        label: t("playlists.label"),
        description: t("playlists.description"),
        leftSection: <IconMusic size={18} />,
        onClick: () => navigate("/playlists"),
      },
      {
        id: "history",
        label: t("history.label"),
        description: t("history.description"),
        leftSection: <IconHistory size={18} />,
        onClick: () => navigate("/history"),
      },
    ],
    [navigate, searchTerm, searchValues, setSearchValues, t],
  );

  const filter: SpotlightFilterFunction = (value, items) => {
    const list = items as SpotlightActionData[];

    if (getSearchTerm(value) !== null) {
      return list.filter((action) => action.id === "search");
    }

    const normalized = value.trim().toLowerCase();
    return list.filter(
      (action) =>
        action.label?.toLowerCase().includes(normalized) ||
        action.description?.toLowerCase().includes(normalized),
    );
  };

  return (
    <Spotlight
      actions={actions}
      query={query}
      onQueryChange={setQuery}
      filter={filter}
      highlightQuery
      searchProps={{
        leftSection: <IconSearch size={18} />,
        placeholder: t("placeholder"),
      }}
      shortcut="mod + k"
      nothingFound={t("nothing.found")}
    />
  );
};
