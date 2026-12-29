// Where playback of the last video stopped, so it can be resumed after the
// app was closed. Kept in localStorage rather than in the database: writes
// must be synchronous to survive the page being closed, and happen too
// often to re-render everything reading the history.
const STORAGE_KEY = "holoplay.resume";

// Too close to the start or the end to be worth resuming.
const MIN_POSITION = 5;
const MIN_REMAINING = 10;

interface ResumePosition {
  videoId: string;
  position: number;
  duration: number;
}

export const saveResumePosition = (value: ResumePosition) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage unavailable or full: the video will start from the beginning.
  }
};

export const parseResumePosition = (
  stored: string | null,
  videoId: string,
): ResumePosition | null => {
  try {
    const value = JSON.parse(stored ?? "null") as ResumePosition | null;
    if (
      value?.videoId !== videoId ||
      !Number.isFinite(value.position) ||
      !Number.isFinite(value.duration) ||
      value.position < MIN_POSITION ||
      value.duration - value.position < MIN_REMAINING
    ) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
};

export const getResumePosition = (videoId: string) => {
  try {
    return parseResumePosition(localStorage.getItem(STORAGE_KEY), videoId);
  } catch {
    return null;
  }
};
