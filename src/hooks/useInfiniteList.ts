import { type QueryKey, useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { useInView } from "react-intersection-observer";

import { retryWhileNoInstance } from "../queryClient";

interface PageResult<TItem, TCursor> {
  items: TItem[];
  // `null` means "no more pages".
  nextCursor: TCursor | null;
}

interface UseInfiniteListOptions<TItem, TCursor> {
  // Changing the key (e.g. a new search query) starts over from the first
  // page; going back to a previous key reuses its cached pages.
  queryKey: QueryKey;
  fetchPage: (cursor: TCursor | null) => Promise<PageResult<TItem, TCursor>>;
  enabled?: boolean;
}

// Infinite list behind an IntersectionObserver sentinel, shared by search
// results (page-number cursor) and channel tabs (continuation token).
export const useInfiniteList = <TItem, TCursor = number>({
  queryKey,
  fetchPage,
  enabled = true,
}: UseInfiniteListOptions<TItem, TCursor>) => {
  const { ref: sentinelRef, inView } = useInView();

  const {
    data,
    error,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam as TCursor | null),
    initialPageParam: null as TCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled,
    retry: retryWhileNoInstance,
    retryDelay: 200,
  });

  // A failed next page is not retried in a loop while the sentinel stays
  // in view: scrolling away and back arms a single retry.
  const retryArmed = useRef(false);
  useEffect(() => {
    if (!inView) {
      retryArmed.current = true;
      return;
    }
    if (!hasNextPage || isFetching) return;
    if (isFetchNextPageError && !retryArmed.current) return;
    retryArmed.current = false;
    fetchNextPage();
  }, [inView, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

  const items = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  return {
    items,
    error,
    isFetching,
    hasNextPage,
    sentinelRef,
    retry: () => void refetch(),
    // Distinguishes "fetching page 1" (full loading state) from "fetching
    // the next page" (small trailing loader below existing items).
    isLoadingMore: isFetchingNextPage,
  };
};
