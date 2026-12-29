import Dexie, { type EntityTable, type Transaction } from "dexie";
import { v4 as uuidv4 } from "uuid";

import type {
  Card,
  CardPlaylist,
  CardVideo,
} from "../../types/interfaces/Card";
import type {
  FavoritePlaylist,
  Playlist,
} from "../../types/interfaces/Playlist";
import type { SearchHistory } from "../../types/interfaces/Search";
import type { Settings } from "../../types/interfaces/Settings";
import { getCardId } from "../../utils/card";
import {
  FAVORITES_TITLE,
  type LibraryPayload,
  getFavoriteKey,
} from "../../utils/libraryPayload";
import { requestPersistentStorage } from "../../utils/persistentStorage";
import { moveItem } from "../../utils/reorder";
import { sponsorBlockCategories } from "../../utils/sponsorBlockCategories";

const SETTINGS_ID = 1;
const HISTORY_LIMIT = 200;
const SEARCH_HISTORY_LIMIT = 20;

// `instances` isn't persisted — SettingsProvider populates it at runtime
// from the fetched Invidious instance list, not from this row.
type SettingsRow = Omit<Settings, "instances"> & { ID: number };
// `videos` is retyped to `unknown[]` here (instead of `Playlist`'s own
// `Card[] | Video[]`) because `Video.recommendedVideos: Video[]` is
// self-referential, which makes Dexie's deep dot-path update typings
// recurse infinitely. Runtime data is unaffected; methods below type
// `videos` precisely (`CardVideo[]`) at their boundaries.
type PlaylistRow = Omit<Playlist, "videos"> & {
  ID: number;
  videos: unknown[];
  createdAt: string;
};
// One row per favorite: keyed by the card's own id (video/channel/playlist
// id), so adding or removing one is a single atomic write instead of
// rewriting one ever-growing array read from a possibly stale snapshot.
interface FavoriteRow {
  id: string;
  card: unknown;
  addedAt: number;
}
type HistoryRow = CardVideo & { ID: number; createdAt: string };
type SearchHistoryRow = SearchHistory & { ID: number };

export type PlaylistTitleErrorReason = "empty" | "duplicate" | "reserved";

export class PlaylistTitleError extends Error {
  readonly reason: PlaylistTitleErrorReason;

  constructor(reason: PlaylistTitleErrorReason) {
    super(`Invalid playlist title (${reason})`);
    this.name = "PlaylistTitleError";
    this.reason = reason;
  }
}

const removeDuplicateVideoId = (cards: Card[]): Card[] => {
  return cards.filter(
    (value, index, self) =>
      index === self.findIndex((t) => getCardId(t) === getCardId(value)),
  );
};

const sameText = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

const defaultSettings = (): SettingsRow => ({
  ID: SETTINGS_ID,
  currentInstance: null,
  defaultInstance: null,
  customInstances: [],
  devices: [],
  receiveRemotePlay: false,
  videoMode: true,
  deviceId: uuidv4(),
  sponsorBlock: true,
  sponsorBlockCategories,
  analytics: true,
  exportFileName: "",
  exportLastDate: "",
  volume: 1,
});

// v1 stored favorites as a pseudo-playlist row titled "Favorites" holding a
// `cards` array (newest first). Move them to the `favorites` table, keeping
// their order, and drop that row.
const migrateFavoritesToTable = async (tx: Transaction) => {
  const playlists = tx.table("playlists");
  const rows = await playlists.where("title").equals(FAVORITES_TITLE).toArray();
  const favoritesRow = rows.find((row) => Array.isArray(row.cards));
  if (!favoritesRow) return;

  const now = Date.now();
  const cards = removeDuplicateVideoId(favoritesRow.cards as Card[]).filter(
    (card) => card && getCardId(card) !== undefined,
  );
  await tx.table("favorites").bulkPut(
    cards.map((card, index) => ({
      id: getFavoriteKey(card),
      card,
      addedAt: now - index,
    })),
  );
  await playlists.delete(favoritesRow.ID);
};

export class DatabaseService extends Dexie {
  settings!: EntityTable<SettingsRow, "ID">;
  playlists!: EntityTable<PlaylistRow, "ID">;
  favorites!: EntityTable<FavoriteRow, "id">;
  history!: EntityTable<HistoryRow, "ID">;
  searchHistory!: EntityTable<SearchHistoryRow, "ID">;

  constructor(name = "holoplay") {
    super(name);
    this.version(1).stores({
      settings: "ID",
      playlists: "++ID, title, playlistId",
      history: "++ID, videoId",
      searchHistory: "++ID",
    });
    this.version(2)
      .stores({ favorites: "&id, addedAt" })
      .upgrade(migrateFavoritesToTable);

    // A fresh database gets its settings row here; `ready` also repairs a
    // database that somehow lacks it (e.g. created before `populate` was
    // wired up), since SettingsProvider renders nothing without that row.
    this.on("populate", (tx) => {
      tx.table("settings").add(defaultSettings());
    });
    this.on("ready", async () => {
      if (!(await this.settings.get(SETTINGS_ID))) {
        await this.settings.add(defaultSettings());
      }
    });
  }

  // --- settings ---

  getSettings() {
    return this.settings.get(SETTINGS_ID);
  }

  updateSettings(changes: Partial<Settings>) {
    return this.settings.update(SETTINGS_ID, changes);
  }

  // Read-modify-write in one transaction, for list settings (devices,
  // custom instances): computing the change from a React snapshot instead
  // could overwrite a concurrent update.
  updateSettingsWith(update: (settings: SettingsRow) => Partial<Settings>) {
    return this.transaction("rw", this.settings, async () => {
      const settings = await this.getSettings();
      if (!settings) return;
      await this.settings.update(SETTINGS_ID, update(settings));
    });
  }

  // --- favorites ---

  async getFavorites() {
    const rows = await this.favorites.orderBy("addedAt").reverse().toArray();
    return rows.map((row) => row.card as Card);
  }

  async addFavorite(card: Card) {
    await this.favorites.put({
      id: getFavoriteKey(card),
      card,
      addedAt: Date.now(),
    });
    requestPersistentStorage();
  }

  removeFavorite(card: Card) {
    return this.favorites.delete(getFavoriteKey(card));
  }

  // --- playlists ---

  getPlaylists() {
    return this.playlists.toArray();
  }

  getPlaylist(ID: number) {
    return this.playlists.get(Number(ID));
  }

  private async assertTitleAvailable(title: string, exceptID?: number) {
    const trimmed = title.trim();
    if (!trimmed) throw new PlaylistTitleError("empty");
    // Reserved: favorites travel as a playlist with this title in export
    // files and sync backups.
    if (sameText(trimmed, FAVORITES_TITLE)) {
      throw new PlaylistTitleError("reserved");
    }
    const taken = await this.playlists
      .filter(
        (playlist) =>
          playlist.ID !== exceptID && sameText(playlist.title, trimmed),
      )
      .count();
    if (taken > 0) throw new PlaylistTitleError("duplicate");
    return trimmed;
  }

  createPlaylist(title: string, videos: CardVideo[] = []) {
    return this.transaction("rw", this.playlists, async () => {
      const playlist = {
        type: "playlist" as const,
        title: await this.assertTitleAvailable(title),
        videos,
        videoCount: videos.length,
        playlistThumbnail: "",
        createdAt: new Date().toISOString(),
      };
      const ID = await this.playlists.add(playlist as PlaylistRow);
      requestPersistentStorage();
      return ID;
    });
  }

  renamePlaylist(ID: number, title: string) {
    return this.transaction("rw", this.playlists, async () => {
      await this.playlists.update(ID, {
        title: await this.assertTitleAvailable(title, ID),
      });
    });
  }

  // Returns false when the video is already in the playlist.
  addVideoToPlaylist(ID: number, video: CardVideo) {
    return this.transaction("rw", this.playlists, async () => {
      const playlist = await this.playlists.get(ID);
      if (!playlist) throw new Error("Playlist not found");
      const videos = playlist.videos as CardVideo[];
      if (videos.some(({ videoId }) => videoId === video.videoId)) {
        return false;
      }
      const updated = [video, ...videos];
      await this.playlists.update(ID, {
        videos: updated,
        videoCount: updated.length,
      });
      return true;
    });
  }

  // Resolves with what `restoreVideoToPlaylist` needs to undo it, or null
  // when there was nothing to remove.
  removeVideoFromPlaylist(ID: number, videoId: string) {
    return this.transaction("rw", this.playlists, async () => {
      const playlist = await this.playlists.get(ID);
      if (!playlist) return null;
      const videos = playlist.videos as CardVideo[];
      const index = videos.findIndex((video) => video.videoId === videoId);
      if (index === -1) return null;
      const updated = videos.filter((video) => video.videoId !== videoId);
      await this.playlists.update(ID, {
        videos: updated,
        videoCount: updated.length,
      });
      return { video: videos[index], index };
    });
  }

  // Puts a removed video back in its place. False if the playlist is gone.
  restoreVideoToPlaylist(ID: number, video: CardVideo, index: number) {
    return this.transaction("rw", this.playlists, async () => {
      const playlist = await this.playlists.get(ID);
      if (!playlist) return false;
      const videos = playlist.videos as CardVideo[];
      // Added again by hand since then.
      if (videos.some(({ videoId }) => videoId === video.videoId)) return true;
      const updated = [
        ...videos.slice(0, index),
        video,
        ...videos.slice(index),
      ];
      await this.playlists.update(ID, {
        videos: updated,
        videoCount: updated.length,
      });
      return true;
    });
  }

  movePlaylistVideo(ID: number, videoId: string, to: number) {
    return this.transaction("rw", this.playlists, async () => {
      const playlist = await this.playlists.get(ID);
      if (!playlist) throw new Error("Playlist not found");
      const videos = playlist.videos as CardVideo[];
      const from = videos.findIndex((video) => video.videoId === videoId);
      if (from === -1) throw new Error("Video not found");
      await this.playlists.update(ID, { videos: moveItem(videos, from, to) });
    });
  }

  deletePlaylist(ID: number) {
    return this.transaction("rw", this.playlists, this.favorites, async () => {
      await this.playlists.delete(ID);
      // A favorited local playlist would otherwise point to nothing.
      await this.favorites.delete(String(ID));
    });
  }

  saveRemotePlaylist(playlist: CardPlaylist) {
    return this.transaction("rw", this.playlists, async () => {
      if (!playlist.playlistId) throw new Error("Not a remote playlist");
      const saved = await this.playlists
        .where("playlistId")
        .equals(playlist.playlistId)
        .count();
      if (saved > 0) return;

      // Copy without `ID`: Dexie writes the generated key back onto the
      // object it's given, which used to turn the cached search result into
      // a "local" playlist.
      const rest: Partial<CardPlaylist> = { ...playlist };
      delete rest.ID;
      await this.playlists.add({
        ...rest,
        createdAt: new Date().toISOString(),
      } as unknown as PlaylistRow);
      requestPersistentStorage();
    });
  }

  deleteRemotePlaylist(playlistId: string) {
    return this.playlists.where("playlistId").equals(playlistId).delete();
  }

  // --- import / export ---

  /**
   * Merges a validated library (see parseLibraryPayload) in one
   * transaction: new favorites go on top, playlists are merged into the
   * local playlist with the same title (case-insensitive) or created.
   * Either everything is written or nothing is.
   */
  importLibrary({ favorites, playlists }: LibraryPayload) {
    return this.transaction("rw", this.playlists, this.favorites, async () => {
      const now = Date.now();
      const existingFavorites = new Set(
        (await this.favorites.toCollection().primaryKeys()) as string[],
      );
      await this.favorites.bulkAdd(
        favorites
          .filter((card) => !existingFavorites.has(getFavoriteKey(card)))
          .map((card, index) => ({
            id: getFavoriteKey(card),
            card,
            addedAt: now - index,
          })),
      );

      const local = await this.playlists.toArray();
      for (const playlist of playlists) {
        const existing = local.find((row) =>
          sameText(row.title, playlist.title),
        );

        if (existing) {
          const known = new Set(
            (existing.videos as CardVideo[]).map(({ videoId }) => videoId),
          );
          const videos = [
            ...(existing.videos as CardVideo[]),
            ...playlist.videos.filter(({ videoId }) => !known.has(videoId)),
          ];
          await this.playlists.update(existing.ID, {
            videos,
            videoCount: videos.length,
          });
          continue;
        }

        const row = {
          type: "playlist" as const,
          title: playlist.title,
          ...(playlist.playlistId ? { playlistId: playlist.playlistId } : {}),
          videos: playlist.videos,
          videoCount: playlist.videos.length,
          playlistThumbnail: "",
          createdAt: new Date().toISOString(),
        } as PlaylistRow;
        row.ID = await this.playlists.add(row);
        local.push(row);
      }
    }).then(() => requestPersistentStorage());
  }

  /**
   * The library in its exchange format (favorites as a "Favorites"
   * pseudo-playlist first, then playlists), optionally limited to the given
   * titles.
   */
  async exportLibrary(titles?: string[]) {
    const include = (title: string) => !titles || titles.includes(title);
    const favorites: FavoritePlaylist = {
      type: "playlist",
      title: FAVORITES_TITLE,
      cards: await this.getFavorites(),
      videos: [],
      videoCount: 0,
      playlistThumbnail: "",
    };
    const playlists = (await this.getPlaylists()).filter(({ title }) =>
      include(title),
    );

    return [...(include(FAVORITES_TITLE) ? [favorites] : []), ...playlists] as (
      Playlist | FavoritePlaylist
    )[];
  }

  // --- history ---

  getVideosHistory() {
    return this.history.orderBy("ID").reverse().toArray();
  }

  getLastVideoPlayed() {
    return this.history.orderBy("ID").last();
  }

  async addToHistory(video: CardVideo) {
    await this.history.add({
      ...video,
      createdAt: new Date().toISOString(),
    } as HistoryRow);

    const count = await this.history.count();
    if (count > HISTORY_LIMIT) {
      const toDelete = await this.history
        .orderBy("ID")
        .limit(count - HISTORY_LIMIT)
        .primaryKeys();
      await this.history.bulkDelete(toDelete);
    }
  }

  // --- search history ---

  // Latest first. The same term may be stored several times by older versions.
  async getSearchHistory(limit = 5) {
    const rows = await this.searchHistory.orderBy("ID").reverse().toArray();
    return rows
      .filter(
        ({ term }, index) =>
          index === rows.findIndex((row) => sameText(row.term, term)),
      )
      .slice(0, limit);
  }

  removeSearchTerm(term: string) {
    return this.searchHistory
      .filter((row) => sameText(row.term, term))
      .delete();
  }

  // Resolves with what `restoreSearchHistory` needs to undo it.
  clearSearchHistory() {
    return this.transaction("rw", this.searchHistory, async () => {
      const rows = await this.searchHistory.toArray();
      await this.searchHistory.clear();
      return rows;
    });
  }

  async restoreSearchHistory(rows: SearchHistoryRow[]) {
    await this.searchHistory.bulkPut(rows);
  }

  async addSearchTerm(term: string) {
    // Searched again: moves to the top.
    await this.removeSearchTerm(term);
    await this.searchHistory.add({
      term,
      createdAt: new Date().toISOString(),
    } as SearchHistoryRow);

    const count = await this.searchHistory.count();
    if (count > SEARCH_HISTORY_LIMIT) {
      const toDelete = await this.searchHistory
        .orderBy("ID")
        .limit(count - SEARCH_HISTORY_LIMIT)
        .primaryKeys();
      await this.searchHistory.bulkDelete(toDelete);
    }
  }
}

export const database = new DatabaseService();
