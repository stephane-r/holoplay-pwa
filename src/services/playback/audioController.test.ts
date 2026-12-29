import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SponsorBlockSegment } from "../../types/interfaces/SponsorBlock";
import { AudioController, type AudioElementLike } from "./audioController";
import type { OpenLiveStream } from "./liveStream";

class FakeAudio extends EventTarget {
  currentTime = 0;
  duration = 100;
  paused = true;
  loop = false;
  volume = 1;
  src = "";
  play = vi.fn(async () => {
    this.paused = false;
    this.dispatchEvent(new Event("play"));
  });
  pause = vi.fn(() => {
    if (this.paused) return;
    this.paused = true;
    this.dispatchEvent(new Event("pause"));
  });
  load = vi.fn();
  removeAttribute = vi.fn((name: string) => {
    if (name === "src") this.src = "";
  });
  fire(type: string) {
    this.dispatchEvent(new Event(type));
  }
  // Moves playback to `seconds` and lets the controller react, like a
  // playback tick would.
  at(seconds: number) {
    this.currentTime = seconds;
    this.fire("seeked");
  }
}

const segment = (startTime: number, endTime: number) =>
  ({ startTime, endTime, UUID: `${startTime}` }) as SponsorBlockSegment;

const chapter = { title: "Chorus", startTime: 10, endTime: 20 };

let audio: FakeAudio;
let controller: AudioController;

beforeEach(() => {
  audio = new FakeAudio();
  controller = new AudioController(audio as unknown as AudioElementLike);
});

describe("loading", () => {
  it("loads and autoplays a source", () => {
    controller.load("https://a.test/1", { autoplay: true });

    expect(audio.src).toBe("https://a.test/1");
    expect(audio.play).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({
      loading: true,
      paused: false,
    });

    audio.fire("canplay");
    expect(controller.getState().loading).toBe(false);
  });

  it("stays paused without autoplay", () => {
    controller.load("https://a.test/1", { autoplay: false });

    expect(audio.play).not.toHaveBeenCalled();
    expect(controller.getState().paused).toBe(true);
  });

  it("resumes at the given position once metadata is loaded", () => {
    controller.load("https://a.test/2", { autoplay: true, resumeAt: 42 });
    audio.fire("loadedmetadata");

    expect(audio.currentTime).toBe(42);
  });

  it("stop() pauses and drops the source", () => {
    controller.load("https://a.test/1", { autoplay: true });
    controller.stop();

    expect(audio.paused).toBe(true);
    expect(audio.src).toBe("");
    expect(controller.getState().paused).toBe(true);
  });
});

describe("commands", () => {
  it("toggles play/pause", () => {
    controller.load("https://a.test/1", { autoplay: false });

    controller.toggle();
    expect(controller.getState().paused).toBe(false);
    controller.toggle();
    expect(controller.getState().paused).toBe(true);
  });

  it("does nothing on toggle without a source", () => {
    controller.toggle();

    expect(audio.play).not.toHaveBeenCalled();
  });

  it("clamps seeks to the duration", () => {
    controller.seek(500);
    expect(audio.currentTime).toBe(100);
    controller.seek(-5);
    expect(audio.currentTime).toBe(0);
  });

  it("seeks by percentage", () => {
    controller.seekToPercentage(25);

    expect(audio.currentTime).toBe(25);
  });

  it("sets repeat on the element", () => {
    controller.setRepeat(true);

    expect(audio.loop).toBe(true);
    expect(controller.getState().repeat).toBe(true);
  });

  it("restores the volume when unmuting", () => {
    controller.setVolume(0.4);
    controller.toggleMute();
    expect(audio.volume).toBe(0);
    controller.toggleMute();
    expect(audio.volume).toBe(0.4);
  });

  it("clamps and persists the volume, unless told not to", () => {
    const onVolumeChange = vi.fn();
    controller.hooks = { onVolumeChange };

    controller.setVolume(1.5);
    expect(audio.volume).toBe(1);
    expect(onVolumeChange).toHaveBeenCalledWith(1);

    controller.setVolume(0.3, { persist: false });
    expect(controller.getState().volume).toBe(0.3);
    expect(onVolumeChange).toHaveBeenCalledTimes(1);
  });
});

describe("time", () => {
  it("publishes the position and duration", () => {
    audio.at(30);

    expect(controller.getTime()).toMatchObject({
      currentTime: 30,
      audioDuration: 100,
      percentage: 30,
      formatedCurrentTime: "00:30",
      duration: "01:40",
    });
  });

  it("notifies time listeners separately from state listeners", () => {
    const onState = vi.fn();
    const onTime = vi.fn();
    controller.subscribeState(onState);
    controller.subscribeTime(onTime);

    audio.at(12);

    expect(onTime).toHaveBeenCalled();
    expect(onState).not.toHaveBeenCalled();
  });
});

describe("chapter loop", () => {
  it("goes back to the chapter start past its end", () => {
    controller.setLoopingChapter(chapter);

    audio.at(15);
    expect(audio.currentTime).toBe(15);
    audio.at(20);
    expect(audio.currentTime).toBe(10);
  });

  it("loops the chapter when the track ends instead of moving on", () => {
    const onEnded = vi.fn();
    controller.hooks = { onEnded };
    controller.setLoopingChapter({ ...chapter, endTime: Infinity });

    audio.fire("ended");

    expect(audio.currentTime).toBe(10);
    expect(audio.play).toHaveBeenCalled();
    expect(onEnded).not.toHaveBeenCalled();
  });

  it("moves on when the track ends without a chapter loop", () => {
    const onEnded = vi.fn();
    controller.hooks = { onEnded };

    audio.fire("ended");

    expect(onEnded).toHaveBeenCalled();
  });
});

describe("SponsorBlock", () => {
  it("skips a segment once", () => {
    controller.setSponsorBlockSegments([segment(5, 8)]);

    audio.at(6);
    expect(audio.currentTime).toBe(8);

    // Seeking back into it on purpose plays it.
    audio.at(6);
    expect(audio.currentTime).toBe(6);
  });

  it("skips segments again after loading a new source", () => {
    controller.setSponsorBlockSegments([segment(5, 8)]);
    audio.at(6);

    controller.load("https://a.test/next", { autoplay: true });
    audio.at(6);

    expect(audio.currentTime).toBe(8);
  });

  it("handles unsorted segments", () => {
    controller.setSponsorBlockSegments([segment(50, 60), segment(5, 8)]);

    audio.at(55);
    expect(audio.currentTime).toBe(60);
  });
});

describe("errors", () => {
  it("reports the position where the source failed", () => {
    const onError = vi.fn();
    controller.hooks = { onError };
    controller.load("https://a.test/1", { autoplay: true });
    audio.currentTime = 73;

    audio.fire("error");

    expect(onError).toHaveBeenCalledWith(73);
    expect(controller.getState().loading).toBe(false);
  });

  it("reports the position to resume at when it couldn't get there", () => {
    const onError = vi.fn();
    controller.hooks = { onError };
    controller.load("https://a.test/1", { autoplay: true, resumeAt: 42 });

    audio.fire("error");

    expect(onError).toHaveBeenCalledWith(42);
  });

  it("ignores the error fired by dropping the source", () => {
    const onError = vi.fn();
    controller.hooks = { onError };
    controller.load("https://a.test/1", { autoplay: true });
    controller.stop();

    audio.fire("error");

    expect(onError).not.toHaveBeenCalled();
  });
});

describe("live streams", () => {
  const setup = () => {
    const close = vi.fn();
    const open = vi.fn<OpenLiveStream>(() => ({ close, handlesErrors: true }));
    controller = new AudioController(
      audio as unknown as AudioElementLike,
      open,
    );
    const getCallbacks = () => open.mock.lastCall![2];
    return { open, close, getCallbacks };
  };

  it("connects, then plays once ready", () => {
    const { open, getCallbacks } = setup();
    controller.load("https://a.test/live", { autoplay: true, live: true });

    expect(open).toHaveBeenCalledTimes(1);
    expect(controller.getState()).toMatchObject({
      live: true,
      loading: true,
      paused: false,
    });
    expect(audio.play).not.toHaveBeenCalled();

    getCallbacks().onReady();
    expect(audio.play).toHaveBeenCalled();
  });

  it("disconnects on pause and reconnects on play", () => {
    const { open, close, getCallbacks } = setup();
    controller.load("https://a.test/live", { autoplay: true, live: true });
    getCallbacks().onReady();

    controller.toggle();
    expect(close).toHaveBeenCalledTimes(1);
    expect(controller.getState().paused).toBe(true);

    controller.toggle();
    expect(open).toHaveBeenCalledTimes(2);
    expect(controller.getState().paused).toBe(false);
  });

  it("can't be moved within", () => {
    setup();
    controller.load("https://a.test/live", { autoplay: true, live: true });
    controller.seek(50);
    expect(audio.currentTime).toBe(0);
  });

  it("reports a failure, and leaves live mode for the next track", () => {
    const { close, getCallbacks } = setup();
    const onError = vi.fn();
    controller.hooks = { onError };
    controller.load("https://a.test/live", { autoplay: true, live: true });
    getCallbacks().onError();
    expect(onError).toHaveBeenCalledWith(0);
    expect(close).toHaveBeenCalled();

    controller.load("https://a.test/1", { autoplay: true });
    expect(controller.getState().live).toBe(false);
    controller.seek(50);
    expect(audio.currentTime).toBe(50);
  });
});
