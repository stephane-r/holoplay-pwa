import type { Playlist } from "../types/interfaces/Playlist";
import { invidiousFetch } from "./invidious";

export const getPlaylist = (playlistId: string) =>
  invidiousFetch<Playlist>(`/api/v1/playlists/${playlistId}`);
