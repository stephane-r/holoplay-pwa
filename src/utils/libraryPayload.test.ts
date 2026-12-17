import { describe, expect, it } from "vitest";

import {
  InvalidLibraryError,
  getLibraryTitles,
  parseLibraryPayload,
  pickFromLibrary,
} from "./libraryPayload";

const video = (videoId: string, extra = {}) => ({
  type: "video",
  videoId,
  title: `Video ${videoId}`,
  thumbnail: `/vi/${videoId}/mqdefault.jpg`,
  liveNow: false,
  lengthSeconds: 120,
  ...extra,
});

describe("parseLibraryPayload", () => {
  it("reads a HoloPlay export file", () => {
    const result = parseLibraryPayload({
      playlists: [
        {
          title: "Favorites",
          cards: [
            video("a"),
            { type: "channel", authorId: "UC1", author: "X" },
          ],
          videos: [],
        },
        { ID: 3, title: "Rock", videos: [video("b")], videoCount: 1 },
      ],
    });

    expect(result.favorites.map((card) => card.type)).toEqual([
      "video",
      "channel",
    ]);
    expect(result.playlists).toEqual([{ title: "Rock", videos: [video("b")] }]);
  });

  it("reads a sync backup (bare array)", () => {
    const result = parseLibraryPayload([
      { title: "Chill", playlistId: "PL123", videos: [video("c")] },
    ]);

    expect(result.playlists).toEqual([
      { title: "Chill", playlistId: "PL123", videos: [video("c")] },
    ]);
  });

  it("reads an Invidious export, where videos are bare ids", () => {
    const result = parseLibraryPayload({
      version: 1,
      subscriptions: [],
      playlists: [
        {
          title: "Mine",
          description: "",
          privacy: "Public",
          videos: ["dQw4w9WgXcQ"],
        },
      ],
    });

    expect(result.playlists[0].videos[0]).toMatchObject({
      type: "video",
      videoId: "dQw4w9WgXcQ",
      thumbnail: "/vi/dQw4w9WgXcQ/mqdefault.jpg",
    });
  });

  it("drops malformed entries and videos", () => {
    const result = parseLibraryPayload([
      null,
      "nope",
      { videos: [video("x")] },
      { title: "   " },
      { title: "Ok", videos: [video("a"), { title: "no id" }, 42, null] },
    ]);

    expect(result.playlists).toEqual([{ title: "Ok", videos: [video("a")] }]);
  });

  it("normalizes missing video fields", () => {
    const [playlist] = parseLibraryPayload([
      { title: "Ok", videos: [{ videoId: "a" }] },
    ]).playlists;

    expect(playlist.videos[0]).toEqual({
      videoId: "a",
      type: "video",
      title: "a",
      thumbnail: "",
      liveNow: false,
      lengthSeconds: 0,
    });
  });

  it("merges playlists sharing a title (case-insensitive) and dedupes videos", () => {
    const result = parseLibraryPayload([
      { title: "Rock", videos: [video("a"), video("b")] },
      { title: "rock ", videos: [video("b"), video("c")] },
    ]);

    expect(result.playlists).toHaveLength(1);
    expect(result.playlists[0].title).toBe("Rock");
    expect(result.playlists[0].videos.map((v) => v.videoId)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("dedupes favorites", () => {
    const result = parseLibraryPayload([
      { title: "Favorites", cards: [video("a"), video("a"), video("b")] },
    ]);

    expect(
      result.favorites.map((card) => card.type === "video" && card.videoId),
    ).toEqual(["a", "b"]);
  });

  it("drops playlist favorites without an id", () => {
    const result = parseLibraryPayload([
      {
        title: "Favorites",
        cards: [
          { type: "playlist", title: "No id", videos: [] },
          { type: "playlist", title: "Remote", playlistId: "PL1" },
        ],
      },
    ]);

    expect(result.favorites).toEqual([
      { type: "playlist", title: "Remote", playlistId: "PL1", videos: [] },
    ]);
  });

  it.each([
    ["an empty object", {}],
    ["null", null],
    ["a string", "hello"],
    ["an empty list", []],
    ["only malformed entries", [{ foo: 1 }]],
    ["playlists that isn't a list", { playlists: "nope" }],
  ])("rejects %s", (_, raw) => {
    expect(() => parseLibraryPayload(raw)).toThrow(InvalidLibraryError);
  });

  it("keeps an empty playlist", () => {
    expect(parseLibraryPayload([{ title: "Empty" }]).playlists).toEqual([
      { title: "Empty", videos: [] },
    ]);
  });
});

describe("getLibraryTitles / pickFromLibrary", () => {
  const library = parseLibraryPayload([
    { title: "Favorites", cards: [video("a")] },
    { title: "Rock", videos: [video("b")] },
    { title: "Jazz", videos: [video("c")] },
  ]);

  it("lists favorites first, then playlists", () => {
    expect(getLibraryTitles(library)).toEqual(["Favorites", "Rock", "Jazz"]);
  });

  it("omits favorites when there are none", () => {
    expect(getLibraryTitles(parseLibraryPayload([{ title: "Rock" }]))).toEqual([
      "Rock",
    ]);
  });

  it("keeps only the picked titles", () => {
    const picked = pickFromLibrary(library, ["Jazz"]);

    expect(picked.favorites).toEqual([]);
    expect(picked.playlists.map(({ title }) => title)).toEqual(["Jazz"]);
  });

  it("keeps favorites when picked", () => {
    expect(pickFromLibrary(library, ["Favorites"]).favorites).toHaveLength(1);
  });
});
