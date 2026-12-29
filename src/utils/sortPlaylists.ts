import type { Playlist } from "../types/interfaces/Playlist";

export type PlaylistSort = "recent" | "title";

export const PLAYLIST_SORTS: PlaylistSort[] = ["recent", "title"];

// `ID` grows with each added playlist.
export const sortPlaylists = (
  playlists: Playlist[],
  sort: PlaylistSort,
  locale?: string,
) =>
  [...playlists].sort((a, b) =>
    sort === "title"
      ? a.title.localeCompare(b.title, locale, {
          numeric: true,
          sensitivity: "base",
        })
      : (b.ID ?? 0) - (a.ID ?? 0),
  );
