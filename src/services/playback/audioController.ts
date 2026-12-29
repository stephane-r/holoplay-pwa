import type { Chapter } from "../../types/interfaces/Chapter";
import type { SponsorBlockSegment } from "../../types/interfaces/SponsorBlock";
import { displayTimeBySeconds } from "../../utils/displayTimeBySeconds";
import {
  type LiveStream,
  type OpenLiveStream,
  openLiveStream,
} from "./liveStream";

// Rarely-changing playback controls — only flip on user action or when a
// new source starts loading.
export interface AudioState {
  paused: boolean;
  loading: boolean;
  repeat: boolean;
  volume: number;
  // The chapter currently being looped (re-seeked to its start once past
  // its end), or null when no chapter is looping.
  loopingChapter: Chapter | null;
  // A live broadcast: no duration, and no moving within it.
  live: boolean;
}

// Continuously-updating transport time (~10x/second while playing). Kept
// in its own store so components only caring about controls don't
// re-render on every tick.
export interface AudioTime {
  audioDuration: number | null;
  duration: string | null;
  currentTime: number | null;
  formatedCurrentTime: string | null;
  percentage: number | null;
}

const initialAudioState: AudioState = {
  paused: true,
  loading: false,
  repeat: false,
  volume: 1,
  loopingChapter: null,
  live: false,
};

const initialAudioTime: AudioTime = {
  audioDuration: null,
  duration: null,
  currentTime: null,
  formatedCurrentTime: null,
  percentage: null,
};

// The subset of HTMLAudioElement this controller uses — lets tests drive it
// with a fake element.
export type AudioElementLike = Pick<
  HTMLAudioElement,
  | "currentTime"
  | "duration"
  | "paused"
  | "loop"
  | "volume"
  | "src"
  | "play"
  | "pause"
  | "load"
  | "removeAttribute"
  | "addEventListener"
>;

interface AudioControllerHooks {
  // Playback reached the end (not called while repeat or a chapter loop
  // handles it).
  onEnded?: () => void;
  // The current source failed; `position` is where playback was.
  onError?: (position: number) => void;
  // State or position changed (for the Media Session).
  onStateChange?: (state: AudioState) => void;
  onPositionChange?: (position: number, duration: number) => void;
  // Volume changed by the user (to persist it).
  onVolumeChange?: (volume: number) => void;
}

interface LoadOptions {
  autoplay: boolean;
  live?: boolean;
  // Seek here once the new source is ready (resuming after a source
  // failure, or after leaving the video embed).
  resumeAt?: number;
}

const TICK_INTERVAL = 100;

type Listener = () => void;

/**
 * The single owner of the <audio> element. Components never touch the
 * element: they read `getState()`/`getTime()` (through hooks) and call the
 * commands below. SponsorBlock skips and chapter loops run here on every
 * tick, so they work whichever player layout is mounted.
 */
export class AudioController {
  private state: AudioState = initialAudioState;
  private time: AudioTime = initialAudioTime;
  private stateListeners = new Set<Listener>();
  private timeListeners = new Set<Listener>();
  private ticker: ReturnType<typeof setInterval> | null = null;
  private resumeAt: number | null = null;
  private volumeBeforeMute = 1;
  private segments: SponsorBlockSegment[] = [];
  private skippedSegments = new Set<SponsorBlockSegment>();
  hooks: AudioControllerHooks = {};

  // The live being played, and its connection: closed while paused.
  private liveUrl: string | null = null;
  private liveStream: LiveStream | null = null;

  constructor(
    private readonly element: AudioElementLike | null,
    private readonly openStream: OpenLiveStream = openLiveStream,
  ) {
    if (!element) return;

    element.addEventListener("play", () => {
      this.setState({ paused: false });
      this.startTicker();
    });
    element.addEventListener("pause", () => {
      this.setState({ paused: true });
      this.stopTicker();
      this.closeLiveStream();
      this.emitTime();
    });
    element.addEventListener("canplay", () =>
      this.setState({ loading: false }),
    );
    element.addEventListener("loadedmetadata", () => {
      if (this.resumeAt !== null) {
        element.currentTime = this.resumeAt;
        this.resumeAt = null;
      }
      this.emitTime();
    });
    element.addEventListener("seeked", () => this.tick());
    element.addEventListener("durationchange", () => this.emitTime());
    element.addEventListener("ended", () => this.handleEnded());
    element.addEventListener("error", () => this.handleError());
  }

  // --- stores (useSyncExternalStore) ---

  subscribeState = (listener: Listener) => {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  };

  subscribeTime = (listener: Listener) => {
    this.timeListeners.add(listener);
    return () => this.timeListeners.delete(listener);
  };

  getState = () => this.state;

  getTime = () => this.time;

  getPosition = () => this.element?.currentTime ?? 0;

  // --- commands ---

  load(url: string, { autoplay, resumeAt, live = false }: LoadOptions) {
    if (!this.element) return;
    this.closeLiveStream();
    this.liveUrl = live ? url : null;
    this.setState({ live });
    if (live) {
      this.resumeAt = null;
      // Silences the previous track while connecting.
      this.element.removeAttribute("src");
      this.element.load();
      this.resetTime();
      if (autoplay) this.connectToLive();
      else this.setState({ loading: false, paused: true });
      return;
    }
    this.resumeAt = resumeAt ?? null;
    this.skippedSegments.clear();
    this.element.src = url;
    this.element.load();
    this.setState({ loading: true, paused: !autoplay });
    this.resetTime();
    if (autoplay) this.play();
  }

  // Drops the current source, e.g. when the video plays through the
  // YouTube embed instead: clearing `src` alone doesn't stop playback.
  stop() {
    if (!this.element) return;
    this.closeLiveStream();
    this.liveUrl = null;
    this.element.pause();
    this.element.removeAttribute("src");
    this.element.load();
    this.resumeAt = null;
    this.setState({
      loading: false,
      paused: true,
      loopingChapter: null,
      live: false,
    });
    this.resetTime();
  }

  play() {
    if (this.liveUrl) {
      if (!this.liveStream) this.connectToLive();
      return;
    }
    // Rejected when the browser blocks autoplay or the source is gone: the
    // paused state already reflects it (no `play` event).
    this.element?.play().catch(() => {});
  }

  pause() {
    if (this.liveUrl) {
      // No `pause` event if it hadn't started yet.
      this.closeLiveStream();
      this.setState({ loading: false, paused: true });
    }
    this.element?.pause();
  }

  toggle() {
    if (this.liveUrl) {
      if (this.state.paused) this.play();
      else this.pause();
      return;
    }
    if (!this.element?.src) return;
    if (this.element.paused) this.play();
    else this.pause();
  }

  seek(seconds: number) {
    if (!this.element || this.liveUrl) return;
    const duration = this.element.duration;
    this.element.currentTime = Number.isFinite(duration)
      ? Math.min(Math.max(seconds, 0), duration)
      : Math.max(seconds, 0);
    this.emitTime();
  }

  seekToPercentage(percentage: number) {
    if (!this.element || !Number.isFinite(this.element.duration)) return;
    this.seek((percentage * this.element.duration) / 100);
  }

  setVolume(volume: number, { persist = true } = {}) {
    const clamped = Math.min(Math.max(volume, 0), 1);
    if (this.element) this.element.volume = clamped;
    this.setState({ volume: clamped });
    if (persist) this.hooks.onVolumeChange?.(clamped);
  }

  toggleMute() {
    const { volume } = this.state;
    if (volume > 0) this.volumeBeforeMute = volume;
    this.setVolume(volume > 0 ? 0 : this.volumeBeforeMute);
  }

  setRepeat(repeat: boolean) {
    if (this.element) this.element.loop = repeat;
    this.setState({ repeat });
  }

  setLoopingChapter(loopingChapter: Chapter | null) {
    this.setState({ loopingChapter });
  }

  setSponsorBlockSegments(segments: SponsorBlockSegment[] | null) {
    this.segments = segments ?? [];
    this.skippedSegments.clear();
  }

  // --- internals ---

  // Always from the latest moment: paused, a live goes on without us.
  private connectToLive() {
    if (!this.element || !this.liveUrl) return;
    const { element } = this;
    this.setState({ loading: true, paused: false });
    this.liveStream = this.openStream(
      element as HTMLMediaElement,
      this.liveUrl,
      {
        onReady: () => {
          element.play().catch((error: Error) => {
            // Blocked by the browser until the user presses play.
            if (error.name === "NotAllowedError") this.pause();
          });
        },
        onError: () => {
          this.closeLiveStream();
          this.setState({ loading: false, paused: true });
          this.hooks.onError?.(0);
        },
      },
    );
  }

  private closeLiveStream() {
    const stream = this.liveStream;
    // Cleared first: closing it can fire `pause` again.
    this.liveStream = null;
    stream?.close();
  }

  private handleEnded() {
    const chapter = this.state.loopingChapter;
    // The last chapter ends at the video's end, which `currentTime` may
    // never reach before `ended` fires.
    if (chapter) {
      this.seek(chapter.startTime);
      this.play();
      return;
    }
    this.hooks.onEnded?.();
  }

  private handleError() {
    // Clearing the source (stop()) can fire an error too.
    if (!this.element?.src || this.liveStream?.handlesErrors) return;
    if (this.liveUrl) {
      if (!this.liveStream) return;
      this.closeLiveStream();
      this.setState({ loading: false, paused: true });
      this.hooks.onError?.(0);
      return;
    }
    // Failed before it could seek to where it had to resume: keep that
    // position for the next source.
    const position = this.resumeAt ?? this.element.currentTime;
    this.setState({ loading: false });
    this.hooks.onError?.(position);
  }

  private tick() {
    if (!this.element || this.liveUrl) return;
    const position = this.element.currentTime;

    const chapter = this.state.loopingChapter;
    if (chapter && position >= chapter.endTime) {
      this.seek(chapter.startTime);
      return;
    }

    // Each segment is skipped once per load: seeking back into it on
    // purpose lets the user watch it.
    const segment = this.segments.find(
      (s) =>
        !this.skippedSegments.has(s) &&
        position >= s.startTime &&
        position < s.endTime,
    );
    if (segment) {
      this.skippedSegments.add(segment);
      this.seek(segment.endTime);
      return;
    }

    this.emitTime();
  }

  private startTicker() {
    this.stopTicker();
    this.ticker = setInterval(() => this.tick(), TICK_INTERVAL);
  }

  private stopTicker() {
    if (this.ticker) clearInterval(this.ticker);
    this.ticker = null;
  }

  private emitTime() {
    if (!this.element || this.liveUrl) return;
    const { currentTime, duration } = this.element;
    const hasDuration = Number.isFinite(duration) && duration > 0;

    this.time = {
      audioDuration: hasDuration ? Math.round(duration) : null,
      duration: hasDuration ? displayTimeBySeconds(duration) : null,
      currentTime: Math.round(currentTime),
      formatedCurrentTime: displayTimeBySeconds(
        currentTime,
        hasDuration ? duration : undefined,
      ),
      percentage: hasDuration ? (100 * currentTime) / duration : 0,
    };
    this.timeListeners.forEach((listener) => listener());
    if (hasDuration) this.hooks.onPositionChange?.(currentTime, duration);
  }

  private resetTime() {
    this.time = initialAudioTime;
    this.timeListeners.forEach((listener) => listener());
  }

  private setState(partial: Partial<AudioState>) {
    const next = { ...this.state, ...partial };
    const changed = (Object.keys(partial) as (keyof AudioState)[]).some(
      (key) => next[key] !== this.state[key],
    );
    if (!changed) return;
    this.state = next;
    this.stateListeners.forEach((listener) => listener());
    this.hooks.onStateChange?.(next);
  }
}

export const audioController = new AudioController(
  typeof Audio === "undefined" ? null : new Audio(),
);
