import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Video } from "../../types/interfaces/Video";

const mocks = vi.hoisted(() => ({
  settings: { videoMode: true, sponsorBlock: true, currentInstance: null },
  position: 0,
  paused: false,
}));

vi.mock("./audioController", () => ({
  audioController: {
    hooks: {},
    load: vi.fn(),
    stop: vi.fn(),
    play: vi.fn(),
    pause: vi.fn(),
    toggle: vi.fn(),
    seek: vi.fn(),
    setLoopingChapter: vi.fn(),
    setSponsorBlockSegments: vi.fn(),
    getPosition: vi.fn(() => mocks.position),
    getState: vi.fn(() => ({ paused: mocks.paused })),
  },
}));
vi.mock("./mediaSession", () => ({
  setupMediaSession: vi.fn(),
  setMediaSessionLive: vi.fn(),
  setMediaSessionMetadata: vi.fn(),
  setMediaSessionPlaybackState: vi.fn(),
  setMediaSessionPosition: vi.fn(),
  setMediaSessionTrackActions: vi.fn(),
}));
vi.mock("../video", () => ({
  getVideo: vi.fn(),
  NO_STREAM_ERROR: () => "no stream",
}));
vi.mock("../sponsor-block", () => ({
  getSponsorBlockSegments: vi.fn(async () => ({ segments: [] })),
}));
vi.mock("../database", () => ({
  database: {
    getSettings: vi.fn(async () => mocks.settings),
    getLastVideoPlayed: vi.fn(async () => undefined),
    addToHistory: vi.fn(async () => {}),
    updateSettings: vi.fn(async () => {}),
  },
}));
vi.mock("../../utils/colorExtractor", () => ({
  extractMainColor: vi.fn(async () => "#112233"),
}));
vi.mock("../../utils/resumePosition", () => ({ saveResumePosition: vi.fn() }));
vi.mock("../../utils/notify", () => ({ notifyError: vi.fn() }));
vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));
vi.mock("i18next", () => ({ t: (key: string) => key }));

const { audioController } = await import("./audioController");
const { getVideo } = await import("../video");
const { getSponsorBlockSegments } = await import("../sponsor-block");
const { notifyError } = await import("../../utils/notify");
const { notifications } = await import("@mantine/notifications");
const { saveResumePosition } = await import("../../utils/resumePosition");
const { PlaybackService } = await import("./index");

const video = (videoId: string) =>
  ({
    videoId,
    title: `Video ${videoId}`,
    author: "Author",
    videoThumbnails: [],
    recommendedVideos: [],
  }) as unknown as Video;

const queue = ["a", "b", "c"].map(video);

const resolveVideo = (
  videoId: string,
  sources = [`https://s.test/${videoId}`],
) =>
  vi.mocked(getVideo).mockResolvedValueOnce({ video: video(videoId), sources });

// Lets pending promise chains (play() awaits several) settle.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

let service: InstanceType<typeof PlaybackService>;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.settings = {
    videoMode: true,
    sponsorBlock: true,
    currentInstance: null,
  };
  mocks.position = 0;
  mocks.paused = false;
  service = new PlaybackService();
});

describe("play", () => {
  it("loads the first source and makes the video current", async () => {
    resolveVideo("b");

    await service.play("b", queue);

    expect(audioController.load).toHaveBeenCalledWith("https://s.test/b", {
      autoplay: true,
    });
    expect(service.getSnapshot()).toMatchObject({
      currentVideoId: "b",
      previousVideoId: "a",
      nextVideoId: "c",
      loadingVideoId: null,
      mode: "audio",
    });
  });

  it("resumes at the given position", async () => {
    resolveVideo("a");

    await service.play("a", queue, 42);

    expect(audioController.load).toHaveBeenCalledWith("https://s.test/a", {
      autoplay: true,
      resumeAt: 42,
    });
  });

  it("remembers the queue's playlist while moving within it", async () => {
    resolveVideo("a");
    await service.play("a", queue, 0, 7);
    expect(service.getSnapshot().playlistId).toBe(7);

    resolveVideo("b");
    service.next();
    await flush();
    expect(service.getSnapshot()).toMatchObject({
      currentVideoId: "b",
      playlistId: 7,
    });

    // From the player's list, which gives the queue back.
    resolveVideo("c");
    await service.play("c", service.getSnapshot().queue);
    expect(service.getSnapshot().playlistId).toBe(7);
  });

  it("forgets the playlist when another queue starts", async () => {
    resolveVideo("a");
    await service.play("a", queue, 0, 7);

    resolveVideo("b");
    await service.play("b", ["b", "d"].map(video));
    expect(service.getSnapshot().playlistId).toBeNull();
  });

  it("keeps the playlist when falling back to YouTube", async () => {
    vi.mocked(getVideo).mockRejectedValueOnce(new Error("down"));

    await service.play("a", queue, 0, "PL1");

    expect(service.getSnapshot()).toMatchObject({
      fallback: "youtube",
      playlistId: "PL1",
    });
  });

  it("saves the position now and then, and on every pause", async () => {
    resolveVideo("a");
    await service.play("a", queue);
    const { onPositionChange } = audioController.hooks;

    onPositionChange?.(10, 600);
    onPositionChange?.(11, 600);
    expect(saveResumePosition).toHaveBeenCalledTimes(1);

    mocks.paused = true;
    onPositionChange?.(12, 600);
    expect(saveResumePosition).toHaveBeenLastCalledWith({
      videoId: "a",
      position: 12,
      duration: 600,
    });
  });

  it("plays even when SponsorBlock fails", async () => {
    vi.mocked(getSponsorBlockSegments).mockRejectedValueOnce(new Error("down"));
    resolveVideo("a");

    await service.play("a", queue);

    expect(service.getSnapshot().currentVideoId).toBe("a");
    expect(audioController.setSponsorBlockSegments).toHaveBeenCalledWith(null);
  });

  it("ignores a slower, older request", async () => {
    let resolveFirst: (
      value: Awaited<ReturnType<typeof getVideo>>,
    ) => void = () => {};
    vi.mocked(getVideo).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFirst = resolve;
      }),
    );
    const first = service.play("a", queue);
    resolveVideo("b");
    await service.play("b", queue);

    resolveFirst({ video: video("a"), sources: ["https://s.test/a"] });
    await first;

    expect(service.getSnapshot().currentVideoId).toBe("b");
    expect(audioController.load).toHaveBeenCalledTimes(1);
  });

  it("doesn't autoplay the audio in video mode", async () => {
    resolveVideo("a");
    await service.play("a", queue);
    service.setMode("video");

    resolveVideo("b");
    await service.play("b", queue);

    expect(audioController.load).toHaveBeenLastCalledWith("https://s.test/b", {
      autoplay: false,
    });
    expect(service.getSnapshot()).toMatchObject({
      mode: "video",
      embedStartTime: 0,
    });
  });
});

describe("YouTube fallback", () => {
  it("plays through the embed when the API fails, with video mode on", async () => {
    vi.mocked(getVideo).mockRejectedValueOnce(new Error("blocked"));

    await service.play("b", queue);

    expect(audioController.stop).toHaveBeenCalled();
    expect(service.getSnapshot()).toMatchObject({
      currentVideoId: "b",
      fallback: "youtube",
      mode: "video",
      url: null,
    });
    expect(service.getSnapshot().video?.video?.title).toBe("Video b");
    expect(notifications.show).toHaveBeenCalled();
  });

  it("shows the error when video mode is off", async () => {
    mocks.settings.videoMode = false;
    vi.mocked(getVideo).mockRejectedValueOnce(new Error("blocked"));

    await service.play("b", queue);

    expect(service.getSnapshot().fallback).toBeNull();
    expect(notifyError).toHaveBeenCalledWith({
      title: "error",
      message: "blocked",
    });
  });

  it("goes back to audio once a video plays normally again", async () => {
    vi.mocked(getVideo).mockRejectedValueOnce(new Error("blocked"));
    await service.play("a", queue);

    resolveVideo("b");
    await service.play("b", queue);

    expect(service.getSnapshot()).toMatchObject({
      mode: "audio",
      fallback: null,
    });
    expect(audioController.load).toHaveBeenCalledWith("https://s.test/b", {
      autoplay: true,
    });
  });
});

describe("source errors", () => {
  it("tries the next source, resuming where it failed", async () => {
    resolveVideo("a", ["https://s.test/1", "https://s.test/2"]);
    await service.play("a", queue);

    audioController.hooks.onError?.(73);
    await flush();

    expect(audioController.load).toHaveBeenLastCalledWith("https://s.test/2", {
      autoplay: true,
      resumeAt: 73,
    });
    expect(service.getSnapshot().url).toBe("https://s.test/2");
  });

  it("falls back to the embed at the same position once out of sources", async () => {
    resolveVideo("a", ["https://s.test/1"]);
    await service.play("a", queue);

    audioController.hooks.onError?.(73);
    await flush();

    expect(service.getSnapshot()).toMatchObject({
      fallback: "youtube",
      mode: "video",
      embedStartTime: 73,
    });
    // Keeps the real metadata, not a placeholder.
    expect(service.getSnapshot().video?.video?.author).toBe("Author");
  });

  it("reports the error once out of sources, with video mode off", async () => {
    mocks.settings.videoMode = false;
    resolveVideo("a", ["https://s.test/1"]);
    await service.play("a", queue);

    audioController.hooks.onError?.(0);
    await flush();

    expect(notifyError).toHaveBeenCalledWith({
      title: "error",
      message: "no stream",
    });
  });
});

describe("navigation", () => {
  beforeEach(async () => {
    resolveVideo("b");
    await service.play("b", queue);
  });

  it("plays the next track when the current one ends", async () => {
    resolveVideo("c");
    audioController.hooks.onEnded?.();
    await flush();

    expect(service.getSnapshot().currentVideoId).toBe("c");
  });

  it("restarts the track when more than 3s in", () => {
    mocks.position = 10;

    service.previous();

    expect(audioController.seek).toHaveBeenCalledWith(0);
    expect(getVideo).toHaveBeenCalledTimes(1);
  });

  it("goes to the previous track near the start", async () => {
    mocks.position = 1;
    resolveVideo("a");

    service.previous();
    await flush();

    expect(service.getSnapshot().currentVideoId).toBe("a");
  });
});

describe("modes", () => {
  beforeEach(async () => {
    resolveVideo("a");
    await service.play("a", queue);
  });

  it("starts the embed where the audio was, and pauses the audio", () => {
    mocks.position = 42.7;

    service.setMode("video");

    expect(audioController.pause).toHaveBeenCalled();
    expect(service.getSnapshot()).toMatchObject({
      mode: "video",
      embedStartTime: 42,
    });
  });

  it("resumes the audio where the embed was", () => {
    service.setMode("video");
    service.registerEmbedPosition(() => 95);

    service.setMode("audio");

    expect(audioController.seek).toHaveBeenCalledWith(95);
    expect(audioController.play).toHaveBeenCalled();
  });

  it("ignores play/pause toggles while the embed plays", () => {
    service.setMode("video");

    service.togglePlayPause();

    expect(audioController.toggle).not.toHaveBeenCalled();
  });

  it("goes on with the next track as audio when the embed ends", async () => {
    service.setMode("video");
    resolveVideo("b");

    service.handleEmbedEnded();
    await flush();

    expect(service.getSnapshot()).toMatchObject({
      currentVideoId: "b",
      mode: "audio",
    });
  });
});

describe("followPlaylistOrder", () => {
  it("reorders what comes next, only for the playlist being played", async () => {
    resolveVideo("a");
    await service.play("a", queue, 0, 7);
    const reordered = ["b", "a", "c"].map(video);

    service.followPlaylistOrder(8, queue, reordered);
    expect(service.getSnapshot().previousVideoId).toBeNull();

    service.followPlaylistOrder(7, queue, reordered);
    expect(service.getSnapshot()).toMatchObject({
      currentVideoId: "a",
      previousVideoId: "b",
      nextVideoId: "c",
      playlistId: 7,
    });
  });
});

describe("queue edits", () => {
  const ids = () =>
    service
      .getSnapshot()
      .queue.map(({ videoId }) => videoId)
      .join("");

  it("adds to a chosen queue, keeping its playlist", async () => {
    resolveVideo("a");
    await service.play("a", queue, 0, 7);

    expect(service.addToQueue(video("x"), "next")).toBe(true);
    service.addToQueue(video("y"), "last");
    expect(ids()).toBe("axbcy");

    // Already there: moved, not duplicated.
    service.addToQueue(video("c"), "next");
    expect(ids()).toBe("acxby");
    expect(service.getSnapshot()).toMatchObject({
      nextVideoId: "c",
      playlistId: 7,
    });

    service.addToQueue(video("a"), "last");
    expect(ids()).toBe("acxby");
  });

  it("puts added videos before the recommendations, in order", async () => {
    vi.mocked(getVideo).mockResolvedValueOnce({
      video: { ...video("a"), recommendedVideos: [video("r"), video("s")] },
      sources: ["https://s.test/a"],
    });
    await service.play("a");

    service.addToQueue(video("x"), "last");
    service.addToQueue(video("y"), "last");
    service.addToQueue(video("z"), "next");
    expect(ids()).toBe("zxyrs");
    expect(service.getSnapshot().nextVideoId).toBe("z");
  });

  it("plays the video when nothing is playing", async () => {
    resolveVideo("x");
    expect(service.addToQueue(video("x"), "last")).toBe(false);
    await flush();
    expect(service.getSnapshot().currentVideoId).toBe("x");
  });

  it("moves and removes videos", async () => {
    resolveVideo("a");
    await service.play("a", queue);

    service.moveInQueue(2, 1);
    expect(ids()).toBe("acb");
    service.removeFromQueue(1);
    expect(ids()).toBe("ab");
    expect(service.getSnapshot().nextVideoId).toBe("b");
  });
});

describe("live streams", () => {
  const playLive = async () => {
    vi.mocked(getVideo).mockResolvedValueOnce({
      video: { ...video("a"), liveNow: true },
      sources: ["https://s.test/live.m3u8"],
    });
    await service.play("a", queue, 30);
  };

  it("starts at the latest moment and never restarts it", async () => {
    await playLive();
    expect(audioController.load).toHaveBeenCalledWith(
      "https://s.test/live.m3u8",
      { autoplay: true, live: true },
    );

    mocks.position = 3000;
    service.previous();
    expect(audioController.seek).not.toHaveBeenCalled();

    service.setMode("video");
    expect(service.getSnapshot().embedStartTime).toBe(0);
  });

  it("gets a new URL when a live that was playing fails", async () => {
    vi.mocked(getVideo).mockReset();
    await playLive();
    const now = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 120_000);
    vi.mocked(getVideo).mockResolvedValueOnce({
      video: { ...video("a"), liveNow: true },
      sources: ["https://s.test/new.m3u8"],
    });

    audioController.hooks.onError?.(0);
    await flush();
    await flush();
    now.mockRestore();

    expect(service.getSnapshot()).toMatchObject({
      url: "https://s.test/new.m3u8",
      fallback: null,
    });
  });

  it("falls back to YouTube when a live never starts", async () => {
    await playLive();
    audioController.hooks.onError?.(0);
    await flush();
    expect(service.getSnapshot().fallback).toBe("youtube");
  });
});
