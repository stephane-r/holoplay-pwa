import { Alert, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { useTrendingFiltersValues } from "../providers/TrendingFilters";
import { getTrendings } from "../services/trending";
import { CardList } from "./CardList";
import { CardListSkeleton } from "./CardListSkeleton";
import { ErrorState } from "./ErrorState";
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
  // first left the loading state up forever.
  if (query.error) {
    return (
      <ErrorState
        onRetry={() => query.refetch()}
        detail={query.error.message}
        compact={horizontal}
      />
    );
  }

  if (!query.data) {
    return <CardListSkeleton horizontal={horizontal} />;
  }

  if (horizontal) {
    if (!query.data.length) {
      return (
        <Alert title={t("list.empty.title")}>
          <Text>{t("list.empty.message")}</Text>
        </Alert>
      );
    }
    return (
      <HorizontalGridList data={query.data.slice(0, 10)} label="Trending" />
    );
  }

  return <CardList data={query.data} label="Trending" />;
});
