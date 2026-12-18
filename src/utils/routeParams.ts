import qs from "qs";

import type {
  Search,
  SearchDate,
  SearchDuration,
  SearchService,
  SearchSortBy,
  SearchTypes,
} from "../types/interfaces/Search";
import type {
  TrendingFilterType,
  TrendingFilters,
} from "../types/interfaces/Trending";

// The URL is the source of truth for search and trending filters: these
// turn a query string (possibly hand-edited or from an old shared link)
// into valid values, falling back to defaults for anything unknown.

export const DEFAULT_SEARCH: Search = {
  q: "",
  type: "video",
  sortBy: "relevance",
  time: "all",
  duration: "all",
  service: "invidious",
};

const SEARCH_TYPES: readonly SearchTypes[] = [
  "video",
  "playlist",
  "channel",
  "all",
];
const SEARCH_SORT_BY: readonly SearchSortBy[] = [
  "relevance",
  "rating",
  "upload_date",
  "view_count",
];
const SEARCH_DATES: readonly SearchDate[] = [
  "all",
  "hour",
  "today",
  "week",
  "month",
  "year",
];
const SEARCH_DURATIONS: readonly SearchDuration[] = [
  "all",
  "short",
  "medium",
  "long",
];
const SEARCH_SERVICES: readonly SearchService[] = [
  "invidious",
  "youtube_music",
];
const TRENDING_TYPES: readonly TrendingFilterType[] = [
  "music",
  "gaming",
  "news",
  "movies",
];

const oneOf = <T extends string>(
  values: readonly T[],
  value: string | null,
  fallback: T,
): T => (values.includes(value as T) ? (value as T) : fallback);

export const parseSearchParams = (search: string): Search => {
  const params = new URLSearchParams(search);
  return {
    q: params.get("q")?.trim() ?? "",
    type: oneOf(SEARCH_TYPES, params.get("type"), DEFAULT_SEARCH.type),
    sortBy: oneOf(SEARCH_SORT_BY, params.get("sortBy"), DEFAULT_SEARCH.sortBy),
    time: oneOf(SEARCH_DATES, params.get("time"), DEFAULT_SEARCH.time),
    duration: oneOf(
      SEARCH_DURATIONS,
      params.get("duration"),
      DEFAULT_SEARCH.duration,
    ),
    service: oneOf(
      SEARCH_SERVICES,
      params.get("service"),
      DEFAULT_SEARCH.service,
    ),
  };
};

const isDefaultSearch = (search: Search) =>
  (Object.keys(DEFAULT_SEARCH) as (keyof Search)[]).every(
    (key) => search[key] === DEFAULT_SEARCH[key],
  );

export const buildSearchUrl = (search: Search) =>
  isDefaultSearch(search) ? "/search" : `/search?${qs.stringify(search)}`;

const REGION = /^[a-z]{2}$/i;

export const parseTrendingParams = (search: string): TrendingFilters => {
  const params = new URLSearchParams(search);
  const region = params.get("region");
  return {
    type: oneOf(TRENDING_TYPES, params.get("type"), "music"),
    region: region && REGION.test(region) ? region.toUpperCase() : null,
  };
};

// The region is only written once chosen: without one, the trending page
// falls back to the visitor's country.
export const buildTrendingUrl = ({ type, region }: TrendingFilters) =>
  `/trending?${qs.stringify(region ? { type, region } : { type })}`;
