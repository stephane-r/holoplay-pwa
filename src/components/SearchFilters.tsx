import { Menu, UnstyledButton } from "@mantine/core";
import { IconChevronDown, IconX } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { useSearchValues, useSetSearchValues } from "../providers/Search";
import type { Search, SearchTypes } from "../types/interfaces/Search";
import { DEFAULT_SEARCH } from "../utils/routeParams";
import pillClasses from "./Pill.module.css";
import classes from "./SearchFilters.module.css";

const TYPES: { value: SearchTypes; label: string }[] = [
  { value: "video", label: "search.filter.type.videos" },
  { value: "playlist", label: "search.filter.type.playlists" },
  { value: "channel", label: "search.filter.type.channel" },
  { value: "all", label: "search.filter.type.all" },
];

type FilterName = "sortBy" | "time" | "duration" | "service";

interface Filter {
  name: FilterName;
  label: string;
  // Values and their translation keys; the default one comes first.
  options: Record<string, string>;
}

const FILTERS: Filter[] = [
  {
    name: "sortBy",
    label: "search.filter.sort.label",
    options: {
      relevance: "search.filter.sort.relevance",
      rating: "search.filter.sort.rating",
      upload_date: "search.filter.sort.upload-date",
      view_count: "search.filter.sort.view-count",
    } satisfies Record<Search["sortBy"], string>,
  },
  {
    name: "time",
    label: "search.filter.time.label",
    options: {
      all: "search.filter.time.all",
      hour: "search.filter.time.hour",
      today: "search.filter.time.today",
      week: "search.filter.time.week",
      month: "search.filter.time.month",
      year: "search.filter.time.year",
    } satisfies Record<Search["time"], string>,
  },
  {
    name: "duration",
    label: "search.filter.duration.label",
    options: {
      all: "search.filter.duration.all",
      short: "search.filter.duration.short",
      medium: "search.filter.duration.medium",
      long: "search.filter.duration.long",
    } satisfies Record<Search["duration"], string>,
  },
  {
    name: "service",
    label: "search.filter.source.label",
    options: {
      invidious: "search.filter.service.invidious",
      youtube_music: "search.filter.service.youtubeMusic",
    } satisfies Record<Search["service"], string>,
  },
];

export const SearchFilters = memo(() => {
  const setSearchValues = useSetSearchValues();
  const searchValues = useSearchValues();
  const { t } = useTranslation();

  const hasFilters = FILTERS.some(
    ({ name }) => searchValues[name] !== DEFAULT_SEARCH[name],
  );

  return (
    <div className={pillClasses.row}>
      <div
        role="group"
        aria-label={t("search.filter.type.label")}
        className={pillClasses.group}
      >
        {TYPES.map(({ value, label }) => (
          <UnstyledButton
            key={value}
            className={pillClasses.pill}
            data-active={searchValues.type === value || undefined}
            aria-pressed={searchValues.type === value}
            onClick={() => setSearchValues({ ...searchValues, type: value })}
          >
            {t(label)}
          </UnstyledButton>
        ))}
      </div>
      <span className={pillClasses.separator} aria-hidden />
      <div className={pillClasses.group}>
        {FILTERS.map((filter) => (
          <FilterMenu key={filter.name} filter={filter} />
        ))}
        {hasFilters ? (
          <UnstyledButton
            className={classes.reset}
            onClick={() =>
              setSearchValues({
                ...DEFAULT_SEARCH,
                q: searchValues.q,
                type: searchValues.type,
              })
            }
          >
            <IconX size={16} />
            {t("search.filter.reset")}
          </UnstyledButton>
        ) : null}
      </div>
    </div>
  );
});

// Shows what it filters on, or the chosen value once there is one.
const FilterMenu: FC<{ filter: Filter }> = memo(
  ({ filter: { name, label, options } }) => {
    const setSearchValues = useSetSearchValues();
    const searchValues = useSearchValues();
    const { t } = useTranslation();

    const value = searchValues[name];
    const isActive = value !== DEFAULT_SEARCH[name];

    return (
      <Menu width={220} position="bottom-start" shadow="md">
        <Menu.Target>
          <UnstyledButton
            className={pillClasses.pill}
            data-active={isActive || undefined}
            aria-label={`${t(label)} : ${t(options[value])}`}
          >
            {t(isActive ? options[value] : label)}
            <IconChevronDown size={16} />
          </UnstyledButton>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{t(label)}</Menu.Label>
          <Menu.RadioGroup
            value={value}
            onChange={(selected) =>
              setSearchValues({ ...searchValues, [name]: selected })
            }
          >
            {Object.entries(options).map(([option, optionLabel]) => (
              <Menu.RadioItem key={option} value={option} closeMenuOnClick>
                {t(optionLabel)}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Dropdown>
      </Menu>
    );
  },
);
