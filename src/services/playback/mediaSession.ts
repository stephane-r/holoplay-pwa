// Media Session API: title/artwork on the lock screen and in OS media
// notifications, and play/pause/previous/next/seek from there, from
// Bluetooth headsets and from hardware media keys.

const SEEK_OFFSET = 10;

const getSession = () =>
  typeof navigator !== "undefined" && "mediaSession" in navigator
    ? navigator.mediaSession
    : null;

const setHandler = (
  action: MediaSessionAction,
  handler: MediaSessionActionHandler | null,
) => {
  try {
    getSession()?.setActionHandler(action, handler);
  } catch {
    // Action not supported by this browser.
  }
};

interface MediaSessionControls {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  getPosition: () => number;
}

export const setupMediaSession = ({
  play,
  pause,
  seekTo,
  getPosition,
}: MediaSessionControls) => {
  if (!getSession()) return;

  setHandler("play", play);
  setHandler("pause", pause);
  setHandler("seekto", (details) => {
    if (details.seekTime !== undefined) seekTo(details.seekTime);
  });
  setHandler("seekbackward", (details) =>
    seekTo(getPosition() - (details.seekOffset ?? SEEK_OFFSET)),
  );
  setHandler("seekforward", (details) =>
    seekTo(getPosition() + (details.seekOffset ?? SEEK_OFFSET)),
  );
};

// Registered only when there's somewhere to go, so the OS greys out (or
// hides) the button otherwise.
export const setMediaSessionTrackActions = ({
  previous,
  next,
}: {
  previous: (() => void) | null;
  next: (() => void) | null;
}) => {
  setHandler("previoustrack", previous);
  setHandler("nexttrack", next);
};

export const setMediaSessionMetadata = (
  track: { title: string; author?: string; artworkUrl: string | null } | null,
) => {
  const session = getSession();
  if (!session) return;

  if (!track || typeof MediaMetadata === "undefined") {
    session.metadata = null;
    return;
  }

  session.metadata = new MediaMetadata({
    title: track.title,
    artist: track.author ?? "",
    album: "HoloPlay",
    artwork: track.artworkUrl ? [{ src: track.artworkUrl }] : [],
  });
};

export const setMediaSessionPlaybackState = (
  state: MediaSessionPlaybackState,
) => {
  const session = getSession();
  if (session) session.playbackState = state;
};

let lastPositionUpdate = 0;

export const setMediaSessionPosition = (position: number, duration: number) => {
  const session = getSession();
  if (!session?.setPositionState) return;

  // The OS extrapolates the position itself: once a second is plenty.
  const now = Date.now();
  if (now - lastPositionUpdate < 1000) return;
  lastPositionUpdate = now;

  try {
    session.setPositionState({
      duration,
      position: Math.min(Math.max(position, 0), duration),
      playbackRate: 1,
    });
  } catch {
    // Invalid values (e.g. a live stream's infinite duration).
  }
};

// Replaces the previous track's progress bar.
export const setMediaSessionLive = () => {
  try {
    getSession()?.setPositionState({ duration: Infinity });
  } catch {
    // Not supported by this browser.
  }
};
