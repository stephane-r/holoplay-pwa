import { Select, UnstyledButton } from "@mantine/core";
import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";

import {
  useSetTrendingFiltersValues,
  useTrendingFiltersValues,
} from "../providers/TrendingFilters";
import type { TrendingFilterType } from "../types/interfaces/Trending";
import { getCountries } from "../utils/countriesCode";
import classes from "./Pill.module.css";

const TYPES: { value: TrendingFilterType; label: string }[] = [
  { value: "music", label: "search.filter.type.musics" },
  { value: "gaming", label: "search.filter.type.gaming" },
  { value: "news", label: "search.filter.type.news" },
  { value: "movies", label: "search.filter.type.movies" },
];

export const TrendingFilters = memo(() => {
  const { t, i18n } = useTranslation();
  const values = useTrendingFiltersValues();
  const setValues = useSetTrendingFiltersValues();
  const countries = useMemo(() => getCountries(i18n.language), [i18n.language]);

  return (
    <div className={classes.row}>
      <div
        role="group"
        aria-label={t("search.filter.type.label")}
        className={classes.group}
      >
        {TYPES.map(({ value, label }) => (
          <UnstyledButton
            key={value}
            className={classes.pill}
            data-active={values.type === value || undefined}
            aria-pressed={values.type === value}
            onClick={() => setValues({ ...values, type: value })}
          >
            {t(label)}
          </UnstyledButton>
        ))}
      </div>
      <span className={classes.separator} aria-hidden />
      <Select
        searchable
        allowDeselect={false}
        aria-label={t("trending.country")}
        placeholder={t("trending.country")}
        radius="xl"
        w={210}
        style={{ flex: "none" }}
        value={values.region}
        onChange={(region) => setValues({ ...values, region })}
        data={countries}
      />
    </div>
  );
});
