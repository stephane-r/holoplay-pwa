import { useQuery } from "@tanstack/react-query";
import { useLiveQuery } from "dexie-react-hooks";

import { database } from "../services/database";
import { getPlaylist } from "../services/playlist";
import type { Playlist } from "../types/interfaces/Playlist";
import { isLocalPlaylistId } from "../utils/playlistIdentity";

type PlaylistState =
  | { status: "loading"; playlist: null }
  | { status: "found"; playlist: Playlist }
  | { status: "error"; playlist: null; error: "not-found" }
  | {
      status: "error";
      playlist: null;
      error: "load";
      detail: string;
      retry: () => void;
    };

export const useGetPlaylist = (playlistId: string | number): PlaylistState => {
  const isLocal = isLocalPlaylistId(playlistId);

  // `undefined` while loading, `null` once known missing (deleted playlist,
  // or a stale link) — the page used to spin forever in that case.
  const localPlaylist = useLiveQuery(
    async () =>
      isLocal
        ? ((await database.getPlaylist(Number(playlistId))) ?? null)
        : null,
    [playlistId, isLocal],
  );

  // Keyed by id, so going from one remote playlist to another (e.g. browser
  // back/forward) shows the right one instead of the first one loaded.
  const remote = useQuery({
    queryKey: ["playlist", playlistId],
    queryFn: () => getPlaylist(String(playlistId)),
    enabled: !isLocal,
    retry: false,
  });

  if (isLocal) {
    if (localPlaylist === undefined)
      return { status: "loading", playlist: null };
    if (localPlaylist === null) {
      return { status: "error", playlist: null, error: "not-found" };
    }
    return { status: "found", playlist: localPlaylist as unknown as Playlist };
  }

  if (remote.error) {
    return {
      status: "error",
      playlist: null,
      error: "load",
      detail: remote.error.message,
      retry: () => void remote.refetch(),
    };
  }
  if (!remote.data) return { status: "loading", playlist: null };
  return { status: "found", playlist: remote.data };
};
