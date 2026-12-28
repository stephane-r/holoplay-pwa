import { QueryClient } from "@tanstack/react-query";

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
// exception is "No current instance": on a fresh boot SettingsProvider may
// still be picking an instance when the first request goes out.
export const retryWhileNoInstance = (failureCount: number, error: Error) =>
  error.message === "No current instance" && failureCount < 5;
