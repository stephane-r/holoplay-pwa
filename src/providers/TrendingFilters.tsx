import {
  type FC,
  type PropsWithChildren,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useLocation } from "react-router-dom";

import type { TrendingFilters } from "../types/interfaces/Trending";
import { getBrowserRegion } from "../utils/browserRegion";
import { buildTrendingUrl, parseTrendingParams } from "../utils/routeParams";
import { useStableNavigate } from "./Navigate";

const DEFAULT_TRENDING: TrendingFilters = { type: "music", region: null };

const TrendingFiltersValuesContext =
  createContext<TrendingFilters>(DEFAULT_TRENDING);
const TrendingUrlContext = createContext(buildTrendingUrl(DEFAULT_TRENDING));

// Same model as SearchProvider: the URL is the state on /trending, the last
// filters are remembered elsewhere (for the dashboard row and the nav link).
// Without a region in the URL, the visitor's country is used.
export const TrendingFiltersProvider: FC<PropsWithChildren> = ({
  children,
}) => {
  const { pathname, search } = useLocation();
  const onTrendingPage = pathname === "/trending";
  const urlFilters = useMemo(
    () => (onTrendingPage ? parseTrendingParams(search) : null),
    [onTrendingPage, search],
  );

  const [lastFilters, setLastFilters] = useState<TrendingFilters>(
    () => urlFilters ?? DEFAULT_TRENDING,
  );
  if (urlFilters && urlFilters !== lastFilters) {
    setLastFilters(urlFilters);
  }
  const filters = urlFilters ?? lastFilters;

  const fallbackRegion = getBrowserRegion(navigator.languages);

  const value = useMemo(
    () => ({ ...filters, region: filters.region ?? fallbackRegion }),
    [filters, fallbackRegion],
  );

  return (
    <TrendingFiltersValuesContext.Provider value={value}>
      <TrendingUrlContext.Provider value={buildTrendingUrl(filters)}>
        {children}
      </TrendingUrlContext.Provider>
    </TrendingFiltersValuesContext.Provider>
  );
};

export const useTrendingFiltersValues = () =>
  useContext(TrendingFiltersValuesContext);

export const useSetTrendingFiltersValues = () => {
  const navigate = useStableNavigate();
  return useCallback(
    (values: TrendingFilters) => navigate(buildTrendingUrl(values)),
    [navigate],
  );
};

export const useTrendingUrl = () => useContext(TrendingUrlContext);
