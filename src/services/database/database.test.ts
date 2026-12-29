import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { CardVideo } from "../../types/interfaces/Card";
import { parseLibraryPayload } from "../../utils/libraryPayload";
import { DatabaseService, PlaylistTitleError } from "./index";

const video = (videoId: string): CardVideo => ({
  type: "video",
  videoId,
  title: `Video ${videoId}`,
  thumbnail: "",
  liveNow: false,
  lengthSeconds: 60,
});

let counter = 0;
let db: DatabaseService;

beforeEach(() => {
  db = new DatabaseService(`test-${++counter}`);
});

afterEach(async () => {
  await db.delete();
});

const titleError = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: PlaylistTitleError) => error.reason,
  );

describe("setup", () => {
  it("creates the settings row on a fresh database", async () => {
    const settings = await db.getSettings();

    expect(settings).toMatchObject({
      currentInstance: null,
      devices: [],
      receiveRemotePlay: false,
    });
    expect(settings?.deviceId).toBeTruthy();
  });

  it("recreates a missing settings row on open", async () => {
    await db.settings.clear();
    db.close();

    const reopened = new DatabaseService(db.name);
    expect(await reopened.getSettings()).toBeTruthy();
    reopened.close();
  });
});

describe("v1 → v2 migration", () => {
  const createV1Database = async (name: string) => {
    const v1 = new Dexie(name);
    v1.version(1).stores({
      settings: "ID",
      playlists: "++ID, title, playlistId",
      history: "++ID, videoId",
      searchHistory: "++ID",
    });
    await v1.table("settings").add({ ID: 1, deviceId: "abc", devices: [] });
    await v1.table("playlists").add({
      type: "playlist",
      title: "Favorites",
      cards: [
        video("newest"),
        { type: "channel", authorId: "UC1", author: "Chan" },
        video("oldest"),
        video("newest"),
      ],
      videos: [],
      videoCount: 0,
    });
    await v1.table("playlists").add({
      type: "playlist",
      title: "Rock",
      videos: [video("r")],
      videoCount: 1,
    });
    v1.close();
  };

  it("moves favorites to their own table, keeping their order", async () => {
    const name = `migration-${++counter}`;
    await createV1Database(name);

    const migrated = new DatabaseService(name);
    const favorites = await migrated.getFavorites();

    expect(
      favorites.map((card) =>
        card.type === "channel"
          ? card.authorId
          : "videoId" in card && card.videoId,
      ),
    ).toEqual(["newest", "UC1", "oldest"]);
    expect((await migrated.getPlaylists()).map(({ title }) => title)).toEqual([
      "Rock",
    ]);
    expect((await migrated.getSettings())?.deviceId).toBe("abc");

    await migrated.delete();
  });
});

describe("favorites", () => {
  it("adds newest first and removes by card id", async () => {
    await db.addFavorite(video("a"));
    await new Promise((resolve) => setTimeout(resolve, 2));
    await db.addFavorite(video("b"));

    expect(
      (await db.getFavorites()).map((c) => "videoId" in c && c.videoId),
    ).toEqual(["b", "a"]);

    await db.removeFavorite(video("a"));
    expect(await db.getFavorites()).toHaveLength(1);
  });

  it("doesn't duplicate a favorite added twice", async () => {
    await db.addFavorite(video("a"));
    await db.addFavorite(video("a"));

    expect(await db.getFavorites()).toHaveLength(1);
  });

  it("keeps concurrent additions", async () => {
    await Promise.all([
      db.addFavorite(video("a")),
      db.addFavorite(video("b")),
      db.addFavorite(video("c")),
    ]);

    expect(await db.getFavorites()).toHaveLength(3);
  });
});

describe("playlists", () => {
  it("creates a playlist with a trimmed title and its video count", async () => {
    const ID = await db.createPlaylist("  Rock  ", [video("a")]);

    expect(await db.getPlaylist(ID)).toMatchObject({
      title: "Rock",
      videoCount: 1,
    });
  });

  it("rejects empty, duplicate (any case) and reserved titles", async () => {
    await db.createPlaylist("Rock");

    expect(await titleError(db.createPlaylist("   "))).toBe("empty");
    expect(await titleError(db.createPlaylist("rock"))).toBe("duplicate");
    expect(await titleError(db.createPlaylist("favorites"))).toBe("reserved");
  });

  it("renames, allowing the playlist's own title", async () => {
    const rock = await db.createPlaylist("Rock");
    await db.createPlaylist("Jazz");

    await db.renamePlaylist(rock, "ROCK");
    expect((await db.getPlaylist(rock))?.title).toBe("ROCK");
    expect(await titleError(db.renamePlaylist(rock, "jazz"))).toBe("duplicate");
  });

  it("adds a video once and keeps videoCount in sync", async () => {
    const ID = await db.createPlaylist("Rock");

    expect(await db.addVideoToPlaylist(ID, video("a"))).toBe(true);
    expect(await db.addVideoToPlaylist(ID, video("a"))).toBe(false);
    await db.addVideoToPlaylist(ID, video("b"));
    await db.removeVideoFromPlaylist(ID, "a");

    expect(await db.getPlaylist(ID)).toMatchObject({
      videoCount: 1,
      videos: [video("b")],
    });
  });

  it("puts a removed video back in its place", async () => {
    const videos = [video("a"), video("b"), video("c")];
    const ID = await db.createPlaylist("Rock", videos);

    const removed = await db.removeVideoFromPlaylist(ID, "b");
    expect(removed).toEqual({ video: video("b"), index: 1 });
    if (!removed) return;

    await db.restoreVideoToPlaylist(ID, removed.video, removed.index);
    // A second undo must not duplicate it.
    await db.restoreVideoToPlaylist(ID, removed.video, removed.index);
    expect(await db.getPlaylist(ID)).toMatchObject({ videoCount: 3, videos });

    expect(await db.removeVideoFromPlaylist(ID, "z")).toBeNull();
    await db.deletePlaylist(ID);
    expect(await db.restoreVideoToPlaylist(ID, video("b"), 1)).toBe(false);
  });

  it("moves a video within a playlist", async () => {
    const ID = await db.createPlaylist("Rock", ["a", "b", "c"].map(video));

    await db.movePlaylistVideo(ID, "a", 2);

    expect((await db.getPlaylist(ID))?.videos).toEqual(
      ["b", "c", "a"].map(video),
    );
    await expect(db.movePlaylistVideo(ID, "z", 0)).rejects.toThrow();
  });

  it("removes a deleted playlist from favorites", async () => {
    const ID = await db.createPlaylist("Rock");
    await db.addFavorite({
      type: "playlist",
      ID,
      title: "Rock",
      videos: [],
      videoCount: 0,
    });

    await db.deletePlaylist(ID);

    expect(await db.getFavorites()).toEqual([]);
  });

  it("saves a remote playlist without mutating it, once", async () => {
    const remote = {
      type: "playlist" as const,
      playlistId: "PL1",
      title: "Remote",
      videos: [video("a")],
      videoCount: 120,
    };

    await db.saveRemotePlaylist(remote);
    await db.saveRemotePlaylist(remote);

    expect(remote).not.toHaveProperty("ID");
    const saved = await db.getPlaylists();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ playlistId: "PL1", title: "Remote" });
  });
});

describe("importLibrary / exportLibrary", () => {
  it("merges into same-title playlists and creates the others", async () => {
    const rock = await db.createPlaylist("Rock", [video("a")]);

    await db.importLibrary(
      parseLibraryPayload([
        { title: "Favorites", cards: [video("f")] },
        { title: "rock", videos: [video("a"), video("b")] },
        { title: "Jazz", videos: [video("j")] },
      ]),
    );

    expect(await db.getPlaylist(rock)).toMatchObject({
      title: "Rock",
      videoCount: 2,
    });
    expect((await db.getPlaylists()).map(({ title }) => title)).toEqual([
      "Rock",
      "Jazz",
    ]);
    expect(await db.getFavorites()).toHaveLength(1);
  });

  it("is idempotent", async () => {
    const library = parseLibraryPayload([
      { title: "Favorites", cards: [video("f")] },
      { title: "Jazz", videos: [video("j")] },
    ]);

    await db.importLibrary(library);
    await db.importLibrary(library);

    expect(await db.getFavorites()).toHaveLength(1);
    expect(await db.getPlaylists()).toMatchObject([
      { title: "Jazz", videoCount: 1 },
    ]);
  });

  it("exports in the legacy exchange format and round-trips", async () => {
    await db.addFavorite(video("f"));
    await db.createPlaylist("Rock", [video("a")]);
    await db.createPlaylist("Jazz", [video("j")]);

    const exported = await db.exportLibrary();
    expect(exported.map(({ title }) => title)).toEqual([
      "Favorites",
      "Rock",
      "Jazz",
    ]);
    expect(exported[0]).toMatchObject({ cards: [video("f")] });

    const other = new DatabaseService(`roundtrip-${++counter}`);
    await other.importLibrary(parseLibraryPayload({ playlists: exported }));
    expect(await other.getFavorites()).toEqual([video("f")]);
    expect((await other.getPlaylists()).map(({ title }) => title)).toEqual([
      "Rock",
      "Jazz",
    ]);
    await other.delete();
  });

  it("exports only the picked titles", async () => {
    await db.createPlaylist("Rock");
    await db.createPlaylist("Jazz");

    expect(
      (await db.exportLibrary(["Jazz"])).map(({ title }) => title),
    ).toEqual(["Jazz"]);
  });
});

describe("history", () => {
  it("returns the last played video", async () => {
    await db.addToHistory(video("a"));
    await db.addToHistory(video("b"));

    expect((await db.getLastVideoPlayed())?.videoId).toBe("b");
  });

  it("caps history at 200 entries", async () => {
    for (let index = 0; index < 205; index += 1) {
      await db.addToHistory(video(String(index)));
    }

    const history = await db.getVideosHistory();
    expect(history).toHaveLength(200);
    expect(history[0].videoId).toBe("204");
  });
});

describe("search history", () => {
  const terms = async (limit?: number) =>
    (await db.getSearchHistory(limit)).map(({ term }) => term);

  it("lists each term once, latest first", async () => {
    for (const term of ["jazz", "rock", "Jazz"]) await db.addSearchTerm(term);

    expect(await terms()).toEqual(["Jazz", "rock"]);
    expect(await terms(1)).toEqual(["Jazz"]);
  });

  it("removes a term, clears everything and restores it", async () => {
    for (const term of ["jazz", "rock", "pop"]) await db.addSearchTerm(term);

    await db.removeSearchTerm("rock");
    expect(await terms()).toEqual(["pop", "jazz"]);

    const removed = await db.clearSearchHistory();
    expect(await terms()).toEqual([]);

    await db.addSearchTerm("folk");
    await db.restoreSearchHistory(removed);
    expect(await terms()).toEqual(["folk", "pop", "jazz"]);
  });
});

describe("updateSettingsWith", () => {
  it("applies concurrent list updates without losing any", async () => {
    const addDevice = (id: string) =>
      db.updateSettingsWith(({ devices }) => ({
        devices: [
          ...devices,
          { id, name: id, type: "mobile", createdAt: "", updatedAt: "" },
        ],
      }));

    await Promise.all([addDevice("a"), addDevice("b"), addDevice("c")]);

    expect((await db.getSettings())?.devices).toHaveLength(3);
  });
});
