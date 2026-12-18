import qs from "qs";

import type { CardVideo } from "../types/interfaces/Card";
import type { TrendingFilters } from "../types/interfaces/Trending";
import { invidiousFetchArray } from "./invidious";

export const getTrendings = (params: TrendingFilters) =>
  invidiousFetchArray<CardVideo>(`/api/v1/trending?${qs.stringify(params)}`);
