interface PlaylistLike {
  ID?: number;
  playlistId?: string;
}

export interface LocalPlaylistIdentity {
  origin: "local";
  id: number;
}

export interface RemotePlaylistIdentity {
  origin: "remote";
  id: string;
}

export type PlaylistIdentity = LocalPlaylistIdentity | RemotePlaylistIdentity;

// A playlist created locally only has `ID`, its Dexie autoincrement key.
// A playlist from an Invidious instance has `playlistId` — and keeps it once
// saved to the library, where Dexie gives it an `ID` too. So `playlistId`
// decides first: checking `ID` first made every saved remote playlist look
// local (edit menu, stale snapshot instead of the live playlist).
// This is the one place that decides, instead of every call site
// re-deriving it with its own check.
export const getPlaylistIdentity = (
  playlist: PlaylistLike,
): PlaylistIdentity | null => {
  if (playlist.playlistId !== undefined) {
    return { origin: "remote", id: playlist.playlistId };
  }
  if (playlist.ID !== undefined) {
    return { origin: "local", id: playlist.ID };
  }
  return null;
};

export const isLocalPlaylist = (playlist: PlaylistLike): boolean =>
  getPlaylistIdentity(playlist)?.origin === "local";

// Same local/remote distinction, but for routes and hooks that only ever
// have the bare id (a route param, a prop) rather than the full playlist
// object — a local playlist's Dexie `ID` is always numeric, a remote one's
// `playlistId` is an opaque string, so the id's own shape tells us which.
export const isLocalPlaylistId = (id: string | number): boolean =>
  !Number.isNaN(Number(id));
