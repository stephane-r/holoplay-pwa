import { Stack } from "@mantine/core";
import { memo } from "react";

import { FeaturedGenreList, MoodList } from "./Genre";
import { RecentSearches } from "./RecentSearches";

// The search page before anything is searched.
export const SearchSuggestions = memo(() => (
  <Stack gap={60} pt={16}>
    <RecentSearches />
    <MoodList />
    <FeaturedGenreList />
  </Stack>
));
