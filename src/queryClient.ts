import { QueryClient } from "@tanstack/react-query";

import { NoInstanceError } from "./services/invidious";

const FIVE_MINUTES = 5 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Browsing data (videos, channels, playlists) can't meaningfully
      // change within a few minutes: without this every query is stale
      // immediately and navigating back refetches from the instance.
      // useRemotePlay polls on its own refetchInterval regardless.
      staleTime: FIVE_MINUTES,
    },
  },
});

// Retrying won't make an invalid channel/video id valid, so fail fast. The
// exception is a missing instance: on a fresh boot SettingsProvider may
// still be picking one when the first request goes out.
export const retryWhileNoInstance = (failureCount: number, error: Error) =>
  error instanceof NoInstanceError && failureCount < 5;
