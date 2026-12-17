import { useEffect, useMemo, useState } from "react";
import { useInView } from "react-intersection-observer";

import type { Card } from "../types/interfaces/Card";

const PAGE_SIZE = 10;

export const usePaginateData = (cards: Card[]) => {
  const [pageCount, setPageCount] = useState(1);
  const { ref, inView } = useInView();

  // Derived from `cards` on every render (instead of copied into state once
  // on mount), so removing a favorite or playing a new video shows up right
  // away, and an initially empty list never yields `undefined`.
  const data = useMemo(
    () => cards.slice(0, pageCount * PAGE_SIZE),
    [cards, pageCount],
  );
  const hasMore = cards.length > pageCount * PAGE_SIZE;

  useEffect(() => {
    if (inView && hasMore) {
      // Reacting to the sentinel entering view (an external signal, via
      // IntersectionObserver) — `pageCount` is a dependency, so this keeps
      // loading chunks while the sentinel stays visible, then stops once
      // there's nothing left.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPageCount((count) => count + 1);
    }
  }, [inView, hasMore, pageCount]);

  return {
    ref,
    data,
  };
};
