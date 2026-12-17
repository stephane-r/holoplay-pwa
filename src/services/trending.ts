import qs from "qs";

import type { TrendingFilters } from "../providers/TrendingFilters";
import type { CardVideo } from "../types/interfaces/Card";
import { fetchJsonArray } from "../utils/fetchJson";
import { getCurrentInstance } from "../utils/getCurrentInstance";

export const getTrendings = async (
  params: TrendingFilters,
): Promise<CardVideo[]> => {
  const apiUrl = (await getCurrentInstance()).uri;
  return fetchJsonArray<CardVideo>(
    `${apiUrl}/api/v1/trending?${qs.stringify(params)}`,
  );
};
