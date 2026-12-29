import { notifications } from "@mantine/notifications";
import { t } from "i18next";

import type { SponsorBlockSegment } from "../../types/interfaces/SponsorBlock";
import type {
  ThumbnailQualityTypes,
  Video,
  VideoThumbnail,
} from "../../types/interfaces/Video";
import { extractMainColor } from "../../utils/colorExtractor";
import { formatedCardVideo } from "../../utils/formatData";
import { notifyError } from "../../utils/notify";
import { followOrder, moveItem } from "../../utils/reorder";
import { saveResumePosition } from "../../utils/resumePosition";
import { database } from "../database";
import { getSponsorBlockSegments } from "../sponsor-block";
import { NO_STREAM_ERROR, getVideo } from "../video";
import { audioController } from "./audioController";
import {
  setMediaSessionLive,
  setMediaSessionMetadata,
  setMediaSessionPlaybackState,
  setMediaSessionPosition,
  setMediaSessionTrackActions,
  setupMediaSession,
} from "./mediaSession";

// Not every video actually has every quality (short videos, some live
// streams, and some instances can omit "sddefault"). Try a few reasonable
// qualities in order before giving up, instead of assuming the first one
// always exists.
const THUMBNAIL_QUALITY_PRIORITY: ThumbnailQualityTypes[] = [
  "sddefault",
  "high",
  "medium",
  "default",
];

const pickThumbnail = (
  thumbnails: VideoThumbnail[],
): VideoThumbnail | undefined => {
  for (const quality of THUMBNAIL_QUALITY_PRIORITY) {
    const thumbnail = thumbnails.find((t) => t.quality === quality);
    if (thumbnail) return thumbnail;
  }
  return thumbnails[0];
};

type Listener = () => void;

export type PlayerMode = "audio" | "video";

export interface PlayerVideo {
  video: Video | null;
  sponsorBlockSegments: SponsorBlockSegment[] | null;
  thumbnailUrl: string | null;
  // Null until extracted, or when the thumbnail has no colour.
  primaryColor: string | null;
}

export const initialPlayerVideoState: PlayerVideo = {
  video: null,
  sponsorBlockSegments: null,
  thumbnailUrl: null,
  primaryColor: null,
};

// Past this many seconds into a track, "previous" restarts it instead of
// going back to the previous track (like most players).
const RESTART_THRESHOLD = 3;
const COLOR_EXTRACTION_TIMEOUT = 6000;
const VOLUME_PERSIST_DELAY = 500;
const POSITION_PERSIST_INTERVAL = 5000;
// A live failing sooner than this never really played.
const LIVE_RETRY_DELAY = 60_000;

export type PlaylistId = string | number;

interface PlaybackSnapshot {
  queue: Video[];
  // The playlist the queue comes from, if any.
  playlistId: PlaylistId | null;
  currentVideoId: string | null;
  previousVideoId: string | null;
  nextVideoId: string | null;
  loadingVideoId: string | null;
  video: PlayerVideo | null;
  url: string | null;
  // Every playable URL found for the current video, best first; `url` is
  // the one being played (see handleAudioError).
  sources: string[];
  // Set when the current video can't be played as audio and goes through
  // the YouTube embed instead (the "video mode" setting).
  fallback: "youtube" | null;
  // "video" while the YouTube embed is shown (by the user, or as the
  // fallback); the audio element is paused meanwhile.
  mode: PlayerMode;
  // Where the embed starts: the audio position when switching to video
  // for the same track, 0 for any other track.
  embedStartTime: number;
}

const EMPTY_SNAPSHOT: PlaybackSnapshot = {
  queue: [],
  playlistId: null,
  currentVideoId: null,
  previousVideoId: null,
  nextVideoId: null,
  loadingVideoId: null,
  video: null,
  url: null,
  sources: [],
  fallback: null,
  mode: "audio",
  embedStartTime: 0,
};

const timeout = (ms: number) =>
  new Promise<null>((resolve) => setTimeout(() => resolve(null), ms));

/**
 * What plays: the queue, the current video and its sources, audio vs video
 * mode, and the YouTube fallback. Drives the AudioController (the only
 * owner of the <audio> element) and the Media Session.
 */
export class PlaybackService {
  private snapshot: PlaybackSnapshot = EMPTY_SNAPSHOT;
  private listeners = new Set<Listener>();
  private playToken = 0;
  // The queue is what the instance recommends, not something the user chose.
  private isSuggestedQueue = false;
  // Put in the queue by the user, one by one.
  private addedVideoIds = new Set<string>();
  private getEmbedPosition: (() => number | null) | null = null;
  private volumeTimer: ReturnType<typeof setTimeout> | null = null;
  private positionSavedAt = 0;
  private liveLoadedAt = 0;

  constructor() {
    audioController.hooks = {
      onEnded: () => this.next(),
      onError: (position) => this.handleAudioError(position),
      onStateChange: (state) =>
        setMediaSessionPlaybackState(state.paused ? "paused" : "playing"),
      onPositionChange: (position, duration) => {
        setMediaSessionPosition(position, duration);
        this.persistPosition(position, duration);
      },
      onVolumeChange: (volume) => this.persistVolume(volume),
    };
    setupMediaSession({
      play: () => this.resume(),
      pause: () => audioController.pause(),
      seekTo: (seconds) => audioController.seek(seconds),
      getPosition: () => audioController.getPosition(),
    });
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", this.persistPositionOnLeave);
    }
  }

  subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  isInQueue(videoId: string) {
    return this.snapshot.queue.some((video) => video.videoId === videoId);
  }

  /**
   * Fetch and load a video, then commit it as the current one. If `queue` is
   * given, it replaces the current queue outright; otherwise, if `videoId`
   * is already in the current queue, playback just moves position within
   * it; failing that, falls back to the video's own recommendations.
   *
   * A monotonic token ensures a newer call always wins over a slower, older
   * one still in flight.
   *
   * `startAt` (seconds) resumes a video instead of starting it over.
   * `playlistId` tells which playlist `queue` comes from.
   */
  play = async (
    videoId: string,
    queue?: Video[],
    startAt = 0,
    playlistId?: PlaylistId,
  ) => {
    const token = ++this.playToken;
    this.commit({ loadingVideoId: videoId });
    let settings: Awaited<ReturnType<typeof database.getSettings>> | undefined;

    try {
      settings = await database.getSettings();
      const [sponsorBlockSegments, data] = await Promise.all([
        // SponsorBlock is a nice-to-have: if the API is down, play the
        // video without segments instead of failing the whole playback.
        settings?.sponsorBlock
          ? getSponsorBlockSegments(videoId).catch(() => ({ segments: null }))
          : { segments: null },
        getVideo(videoId),
      ]);

      if (token !== this.playToken) return;

      let thumbnailUrl =
        pickThumbnail(data.video.videoThumbnails ?? [])?.url ?? null;
      if (thumbnailUrl?.startsWith("/")) {
        thumbnailUrl = `${settings?.currentInstance?.uri}${thumbnailUrl}`;
      }

      this.recordHistory(data.video);

      const resolvedQueue =
        queue ??
        (this.isInQueue(videoId)
          ? this.snapshot.queue
          : data.video.recommendedVideos);
      // Back to audio once a video plays normally after a fallback; a mode
      // picked by the user is kept.
      const mode =
        this.snapshot.fallback === "youtube" ? "audio" : this.snapshot.mode;

      if (videoId !== this.snapshot.currentVideoId) {
        // Chapter boundaries are meaningless for another video.
        audioController.setLoopingChapter(null);
      }
      audioController.setSponsorBlockSegments(sponsorBlockSegments.segments);
      const live = Boolean(data.video.liveNow);
      if (live) {
        this.liveLoadedAt = Date.now();
        setMediaSessionLive();
      }
      audioController.load(data.sources[0], {
        autoplay: mode === "audio",
        resumeAt: startAt > 0 && !live ? startAt : undefined,
        live: live || undefined,
      });

      this.trackQueueOrigin(resolvedQueue, !queue);
      this.commit({
        queue: resolvedQueue,
        playlistId: this.resolvePlaylistId(resolvedQueue, playlistId),
        currentVideoId: videoId,
        loadingVideoId: null,
        video: {
          video: data.video,
          thumbnailUrl,
          // Extracted in the background (see below): waiting for it used
          // to delay every track start, by up to 10s when the thumbnail
          // didn't load.
          primaryColor: null,
          sponsorBlockSegments: sponsorBlockSegments.segments,
        },
        url: data.sources[0],
        sources: data.sources,
        fallback: null,
        mode,
        embedStartTime: live ? 0 : Math.floor(startAt),
      });

      this.extractPrimaryColor(token, videoId, thumbnailUrl);
    } catch (error) {
      if (token !== this.playToken) return;
      if (settings?.videoMode) {
        this.fallbackToYoutube(videoId, queue, startAt, playlistId);
        return;
      }
      this.commit({ loadingVideoId: null });
      notifyError({ title: t("error"), message: (error as Error).message });
    }
  };

  next = () => {
    const { nextVideoId } = this.snapshot;
    if (nextVideoId) this.play(nextVideoId);
  };

  /**
   * Puts a video right after the current one, or at the end of the queue. The
   * end comes before the recommendations: what the user picked goes first.
   * Plays it (and returns false) if there's nothing to wait for.
   */
  addToQueue(video: Video, position: "next" | "last"): boolean {
    const { currentVideoId } = this.snapshot;
    if (!currentVideoId) {
      this.play(video.videoId, [video]);
      return false;
    }
    if (video.videoId === currentVideoId) return false;

    const queue = this.snapshot.queue.filter(
      ({ videoId }) => videoId !== video.videoId,
    );
    // 0 when the current video isn't in the queue (recommendations): the
    // first one plays next.
    let index =
      queue.findIndex(({ videoId }) => videoId === currentVideoId) + 1;
    if (position === "last") {
      if (this.isSuggestedQueue) {
        while (this.addedVideoIds.has(queue[index]?.videoId)) index += 1;
      } else {
        index = queue.length;
      }
    }
    queue.splice(index, 0, video);
    this.addedVideoIds.add(video.videoId);
    this.commit({ queue });
    return true;
  }

  removeFromQueue = (index: number) => {
    this.commit({ queue: this.snapshot.queue.filter((_, i) => i !== index) });
  };

  moveInQueue = (from: number, to: number) => {
    this.commit({ queue: moveItem(this.snapshot.queue, from, to) });
  };

  // The playlist being played was reordered: what comes next follows, without
  // touching the current video. A shuffled queue keeps its own order.
  followPlaylistOrder(
    playlistId: PlaylistId,
    before: { videoId: string }[],
    after: { videoId: string }[],
  ) {
    if (this.snapshot.playlistId !== playlistId) return;
    const queue = followOrder(this.snapshot.queue, before, after);
    if (queue) this.commit({ queue });
  }

  previous = () => {
    const { previousVideoId, mode, url } = this.snapshot;
    if (
      mode === "audio" &&
      url &&
      !this.isLive() &&
      audioController.getPosition() > RESTART_THRESHOLD
    ) {
      audioController.seek(0);
      return;
    }
    if (previousVideoId) this.play(previousVideoId);
  };

  togglePlayPause = () => {
    // The embed has its own controls; the hidden audio must stay paused.
    if (this.snapshot.mode === "video") return;
    audioController.toggle();
  };

  setMode = (mode: PlayerMode) => {
    if (mode === this.snapshot.mode) return;

    if (mode === "video") {
      const embedStartTime = this.isLive()
        ? 0
        : Math.floor(audioController.getPosition());
      audioController.pause();
      this.commit({ mode, embedStartTime });
      return;
    }

    // Leaving the embed: carry on from where it was, as audio.
    const position = this.getEmbedPosition?.() ?? null;
    this.commit({ mode });
    if (this.snapshot.url) {
      if (position !== null) audioController.seek(position);
      audioController.play();
    }
  };

  // The embed reports its position this way, so leaving video mode resumes
  // the audio where the video was rather than where the audio was paused.
  registerEmbedPosition = (getPosition: (() => number | null) | null) => {
    this.getEmbedPosition = getPosition;
  };

  // The embed reached the end of the video (repeat is handled by its own
  // `loop`): go on with the next track, as audio.
  handleEmbedEnded = () => {
    const { nextVideoId } = this.snapshot;
    if (!nextVideoId) return;
    this.commit({ mode: "audio" });
    this.play(nextVideoId);
  };

  private isLive() {
    return Boolean(this.snapshot.video?.video?.liveNow);
  }

  private resume() {
    if (this.snapshot.mode === "audio") audioController.play();
  }

  /**
   * The current source failed: try the next one found for this video,
   * resuming at the same position (a dropped connection or an expired URL
   * used to restart the track from 0). Out of sources, fall back to the
   * YouTube embed if video mode is enabled.
   */
  private async handleAudioError(position: number) {
    const { sources, url, currentVideoId, mode } = this.snapshot;
    const next = sources[sources.indexOf(url ?? "") + 1];
    const live = this.isLive();

    // It was playing: its URL expired (they last a few hours) or the
    // connection dropped. Start over with a new one.
    if (
      live &&
      currentVideoId &&
      Date.now() - this.liveLoadedAt > LIVE_RETRY_DELAY
    ) {
      this.play(currentVideoId);
      return;
    }

    if (next) {
      audioController.load(next, {
        autoplay: mode === "audio",
        resumeAt: position > 0 ? position : undefined,
        live: live || undefined,
      });
      this.commit({ url: next });
      return;
    }

    const settings = await database.getSettings();
    if (settings?.videoMode && currentVideoId) {
      this.fallbackToYoutube(currentVideoId, undefined, position);
      return;
    }
    notifyError({ title: t("error"), message: NO_STREAM_ERROR() });
  }

  /**
   * The video can't be played as audio (Invidious API failure, or every
   * stream failed): play it through the YouTube embed instead. The single
   * path for both cases.
   */
  private fallbackToYoutube(
    videoId: string,
    queue?: Video[],
    startAt = 0,
    playlistId?: PlaylistId,
  ) {
    audioController.stop();

    const current =
      this.snapshot.currentVideoId === videoId ? this.snapshot.video : null;
    const knownQueue =
      queue ?? (this.isInQueue(videoId) ? this.snapshot.queue : []);

    this.trackQueueOrigin(knownQueue, false);
    this.commit({
      queue: knownQueue,
      playlistId: this.resolvePlaylistId(knownQueue, playlistId),
      currentVideoId: videoId,
      loadingVideoId: null,
      video: current ?? this.placeholderVideo(videoId, knownQueue),
      url: null,
      sources: [],
      fallback: "youtube",
      mode: "video",
      embedStartTime: Math.floor(startAt),
    });
    notifications.show({
      title: t("player.fallback.youtube.title"),
      message: t("player.fallback.youtube.message"),
    });
  }

  // To call before committing a queue that may be another one.
  private trackQueueOrigin(queue: Video[], isSuggested: boolean) {
    if (queue === this.snapshot.queue) return;
    this.isSuggestedQueue = isSuggested;
    this.addedVideoIds.clear();
  }

  // Moving within the current queue keeps its playlist; another queue only has
  // one if it was given.
  private resolvePlaylistId(queue: Video[], playlistId?: PlaylistId) {
    return (
      playlistId ??
      (queue === this.snapshot.queue ? this.snapshot.playlistId : null)
    );
  }

  // What the player shows (title, thumbnail…) when the API gave nothing:
  // taken from the list the video was started from, when known.
  private placeholderVideo(videoId: string, queue: Video[]): PlayerVideo {
    const known = queue.find((video) => video.videoId === videoId);
    const thumbnails = known?.videoThumbnails?.length
      ? known.videoThumbnails
      : [
          {
            quality: "maxresdefault" as const,
            url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            width: 480,
            height: 360,
          },
        ];
    const video = {
      ...known,
      videoId,
      title: known?.title ?? "",
      videoThumbnails: thumbnails,
      recommendedVideos: [],
      adaptiveFormats: [],
      chapters: [],
    } as Video;

    return {
      video,
      thumbnailUrl: pickThumbnail(thumbnails)?.url ?? null,
      primaryColor: null,
      sponsorBlockSegments: null,
    };
  }

  private async recordHistory(video: Video) {
    const lastVideoPlayed = await database.getLastVideoPlayed();
    if (lastVideoPlayed?.videoId !== video.videoId) {
      await database.addToHistory(formatedCardVideo(video));
    }
  }

  private async extractPrimaryColor(
    token: number,
    videoId: string,
    url: string | null,
  ) {
    if (!url) return;
    const primaryColor = await Promise.race([
      extractMainColor(videoId, url),
      timeout(COLOR_EXTRACTION_TIMEOUT),
    ]);
    const video = this.snapshot.video;
    if (token !== this.playToken || !primaryColor || !video) return;
    this.commit({ video: { ...video, primaryColor } });
  }

  private persistVolume(volume: number) {
    if (this.volumeTimer) clearTimeout(this.volumeTimer);
    // Debounced: dragging the volume slider changes it many times a
    // second, and each settings write re-renders every useSettings()
    // consumer.
    this.volumeTimer = setTimeout(
      () => database.updateSettings({ volume }),
      VOLUME_PERSIST_DELAY,
    );
  }

  // Called on every tick while playing, so throttled; a pause is always
  // saved, as nothing else will be until playback resumes.
  private persistPosition(position: number, duration: number) {
    const videoId = this.snapshot.currentVideoId;
    const now = Date.now();
    if (
      !videoId ||
      (!audioController.getState().paused &&
        now - this.positionSavedAt < POSITION_PERSIST_INTERVAL)
    ) {
      return;
    }
    this.positionSavedAt = now;
    saveResumePosition({ videoId, position, duration });
  }

  private persistPositionOnLeave = () => {
    const { currentVideoId, mode, video } = this.snapshot;
    const position =
      mode === "video"
        ? this.getEmbedPosition?.()
        : audioController.getPosition();
    const duration = video?.video?.lengthSeconds;
    if (!currentVideoId || !position || !duration) return;
    saveResumePosition({ videoId: currentVideoId, position, duration });
  };

  private commit(partial: Partial<PlaybackSnapshot>) {
    const previous = this.snapshot;
    const merged = { ...previous, ...partial };
    const index = merged.queue.findIndex(
      (video) => video.videoId === merged.currentVideoId,
    );
    this.snapshot = {
      ...merged,
      previousVideoId: merged.queue[index - 1]?.videoId ?? null,
      nextVideoId: merged.queue[index + 1]?.videoId ?? null,
    };

    this.syncMediaSession(previous);
    this.listeners.forEach((listener) => listener());
  }

  private syncMediaSession(previous: PlaybackSnapshot) {
    const { video, nextVideoId, previousVideoId } = this.snapshot;

    if (video !== previous.video) {
      setMediaSessionMetadata(
        video?.video
          ? {
              title: video.video.title,
              author: video.video.author,
              artworkUrl: video.thumbnailUrl,
            }
          : null,
      );
    }
    if (
      nextVideoId !== previous.nextVideoId ||
      previousVideoId !== previous.previousVideoId ||
      video !== previous.video
    ) {
      setMediaSessionTrackActions({
        previous: video ? this.previous : null,
        next: nextVideoId ? this.next : null,
      });
    }
  }
}

export const playbackService = new PlaybackService();
