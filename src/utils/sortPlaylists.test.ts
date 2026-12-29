import { describe, expect, it } from "vitest";

import type { Playlist } from "../types/interfaces/Playlist";
import { sortPlaylists } from "./sortPlaylists";

const playlists = [
  { ID: 1, title: "Mix 10" },
  { ID: 2, title: "été" },
  { ID: 3, title: "mix 2" },
] as Playlist[];

const ids = (list: Playlist[]) => list.map(({ ID }) => ID);

describe("sortPlaylists", () => {
  it("puts the last added first", () => {
    expect(ids(sortPlaylists(playlists, "recent"))).toEqual([3, 2, 1]);
  });

  it("sorts titles whatever their case and accents, numbers by value", () => {
    expect(ids(sortPlaylists(playlists, "title", "fr"))).toEqual([2, 3, 1]);
  });

  it("leaves the original list alone", () => {
    sortPlaylists(playlists, "recent");
    expect(ids(playlists)).toEqual([1, 2, 3]);
  });
});
