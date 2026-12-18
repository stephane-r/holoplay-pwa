export type TrendingFilterType = "music" | "gaming" | "news" | "movies";

export interface TrendingFilters {
  type: TrendingFilterType;
  region: string | null;
}
