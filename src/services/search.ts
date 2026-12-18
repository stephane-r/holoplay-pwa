import qs from "qs";

import type { Card } from "../types/interfaces/Card";
import type { Search } from "../types/interfaces/Search";
import { fetchJsonArray } from "../utils/fetchJson";
import { invidiousFetchArray } from "./invidious";

interface SearchParams extends Search {
  page: number;
}

export const search = async ({
  sortBy: sort_by,
  ...params
}: SearchParams): Promise<Card[]> => {
  const query = qs.stringify({ ...params, sort_by });

  switch (params.service) {
    case "invidious":
      return invidiousFetchArray<Card>(`/api/v1/search?${query}`);
    case "youtube_music":
      return fetchJsonArray<Card>(
        `${process.env.REACT_APP_API_URL}/api/ytMusic/search?${query}`,
      );
    default:
      throw new Error("Invalid service");
  }
};
