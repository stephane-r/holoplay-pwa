import { Alert, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { useTrendingFiltersValues } from "../providers/TrendingFilters";
import { getTrendings } from "../services/trending";
import { CardList } from "./CardList";
import { HorizontalGridList } from "./HorizontalGridList";

interface TrendingProps {
  horizontal?: boolean;
}

export const Trending: FC<TrendingProps> = memo(({ horizontal = false }) => {
  const trendingFiltersValues = useTrendingFiltersValues();
  const query = useQuery({
    queryKey: ["trending", trendingFiltersValues],
    queryFn: () => getTrendings(trendingFiltersValues),
    enabled: Boolean(trendingFiltersValues.region),
  });
  const { t } = useTranslation();

  // Error first: a failed query has no data, so checking `!query.data`
  // first left the "Loading..." text up forever.
  if (query.error) {
    return <Text>{t("error")}</Text>;
  }

  if (!query.data) {
    return <Text>{t("loading")}</Text>;
  }

  if (horizontal) {
    if (!query.data.length) {
      return (
        <Alert title={t("recently.play.alert.title")}>
          <Text>{t("recently.play.alert.message")}</Text>
        </Alert>
      );
    }
    return (
      <HorizontalGridList data={query.data.slice(0, 10)} label="Trending" />
    );
  }

  return <CardList data={query.data} label="Trending" />;
});
