import { Alert } from "@mantine/core";
import { IconSearch, IconSearchOff } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useInfiniteList } from "../hooks/useInfiniteList";
import { useSearchValues } from "../providers/Search";
import { search } from "../services/search";
import type { Card } from "../types/interfaces/Card";
import { CardList } from "./CardList";
import { CardListSkeleton } from "./CardListSkeleton";
import { ButtonExploreGenres, EmptyState } from "./EmptyState";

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
      <EmptyState
        icon={IconSearch}
        title={t("search.result.alert.title")}
        message={t("search.result.alert.message")}
        action={<ButtonExploreGenres />}
      />
    );
  }

  if (cards.length === 0 && error) {
    return (
      <Alert title="Error" color="red" radius="md">
        {error.message}
      </Alert>
    );
  }

  // The search itself succeeded but turned up nothing — distinct from
  // still loading the first page, which the branch below covers.
  if (cards.length === 0 && !isFetching) {
    return (
      <EmptyState
        icon={IconSearchOff}
        title={t("search.empty.title")}
        message={t("search.empty.message")}
      />
    );
  }

  if (cards.length === 0) {
    return <CardListSkeleton />;
  }

  return (
    <>
      <CardList label={`Search result list ${searchValues.q}`} data={cards} />
      <button ref={sentinelRef} style={{ opacity: 0 }} />
      {isLoadingMore ? <CardListSkeleton rows={1} /> : null}
    </>
  );
});
