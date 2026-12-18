import { Alert, LoadingOverlay, Paper } from "@mantine/core";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useInfiniteList } from "../hooks/useInfiniteList";
import { useSearchValues } from "../providers/Search";
import { NoInstanceError } from "../services/invidious";
import { search } from "../services/search";
import type { Card } from "../types/interfaces/Card";
import { CardList } from "./CardList";

export const SearchResult = memo(() => {
  const searchValues = useSearchValues();
  const { t } = useTranslation();

  const {
    items: cards,
    error,
    isFetching,
    isLoadingMore,
    sentinelRef,
  } = useInfiniteList<Card, number>({
    queryKey: ["search", searchValues],
    enabled: searchValues.q.length > 0,
    fetchPage: async (cursor) => {
      const page = cursor ?? 1;
      const items = await search({ ...searchValues, page });
      // No end-of-results marker: an empty page is the end.
      return { items, nextCursor: items.length > 0 ? page + 1 : null };
    },
  });

  if (searchValues.q.length === 0) {
    return (
      <Alert title={t("search.result.alert.title")} color="blue" radius="md">
        {t("search.result.alert.message")}
      </Alert>
    );
  }

  // NoInstanceAlert, above every page, already says it and what to do.
  if (error instanceof NoInstanceError) {
    return null;
  }

  if (cards.length === 0 && error) {
    return (
      <Alert title={t("error")} color="red" radius="md">
        {error.message}
      </Alert>
    );
  }

  // The search itself succeeded but turned up nothing — distinct from
  // still loading the first page, which the branch below already covers.
  if (cards.length === 0 && !isFetching) {
    return (
      <Alert title={t("list.empty.title")} color="blue" radius="md">
        {t("list.empty.message")}
      </Alert>
    );
  }

  return (
    <Paper
      pos="relative"
      mih={cards.length === 0 ? 300 : undefined}
      radius="md"
      style={{ overflow: "hidden" }}
    >
      {cards.length > 0 ? (
        <CardList label={`Search result list ${searchValues.q}`} data={cards} />
      ) : (
        <LoadingOverlay visible />
      )}
      <button ref={sentinelRef} style={{ opacity: 0 }} />
      {isLoadingMore ? (
        <Paper
          h={100}
          pos="relative"
          radius="md"
          style={{ overflow: "hidden" }}
        >
          <LoadingOverlay visible />
        </Paper>
      ) : null}
    </Paper>
  );
});
