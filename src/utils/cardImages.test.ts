import { describe, expect, it } from "vitest";

import type { CardPlaylist } from "../types/interfaces/Card";
import { getPlaylistImages, resolveImageUrl } from "./cardImages";

const playlist = (
  thumbnails: string[],
  playlistThumbnail?: string,
): CardPlaylist => ({
  type: "playlist",
  title: "Playlist",
  videoCount: thumbnails.length,
  videos: thumbnails.map((thumbnail, index) => ({
    type: "video",
    videoId: String(index),
    title: "",
    thumbnail,
    liveNow: false,
    lengthSeconds: 1,
  })),
  playlistThumbnail,
});

describe("getPlaylistImages", () => {
  it("uses the first four different images", () => {
    expect(
      getPlaylistImages(playlist(["/a", "/a", "/b", "/c", "/d", "/e"])),
    ).toEqual(["/a", "/b", "/c", "/d"]);
  });

  it("uses a single image when there are fewer than four", () => {
    expect(getPlaylistImages(playlist(["/a", "/b", "/c"]))).toEqual(["/a"]);
  });

  it("falls back to the playlist's own image, through the instance", () => {
    expect(
      getPlaylistImages(
        playlist([], "https://i.ytimg.com/vi/abc/hqdefault.jpg?sqp=x"),
      ),
    ).toEqual(["/vi/abc/hqdefault.jpg"]);
    expect(getPlaylistImages(playlist([], ""))).toEqual([]);
  });
});

it("only prefixes relative images with the instance", () => {
  expect(resolveImageUrl("/vi/a.jpg", "https://i.test")).toBe(
    "https://i.test/vi/a.jpg",
  );
  expect(resolveImageUrl("https://x.test/a", "https://i.test")).toBe(
    "https://x.test/a",
  );
  expect(resolveImageUrl("//x.test/a", "https://i.test")).toBe("//x.test/a");
});
