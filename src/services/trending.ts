import qs from "qs";

import type { TrendingFilters } from "../providers/TrendingFilters";
import type { CardVideo } from "../types/interfaces/Card";
import { invidiousFetchArray } from "./invidious";

export const getTrendings = (params: TrendingFilters) =>
  invidiousFetchArray<CardVideo>(`/api/v1/trending?${qs.stringify(params)}`);
