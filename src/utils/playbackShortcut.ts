export type PlaybackShortcut =
  "toggle" | "backward" | "forward" | "previous" | "next" | "mute" | "help";

type ShortcutKeys = Pick<
  KeyboardEvent,
  "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "repeat"
>;

export const getPlaybackShortcut = ({
  key,
  altKey,
  ctrlKey,
  metaKey,
  shiftKey,
  repeat,
}: ShortcutKeys): PlaybackShortcut | null => {
  // Browser and system shortcuts (Alt+Left goes back, for one).
  if (altKey || ctrlKey || metaKey) return null;

  // Whether "?" needs Shift depends on the keyboard layout.
  if (key === "?") return "help";

  if (key === "ArrowLeft") return shiftKey ? "previous" : "backward";
  if (key === "ArrowRight") return shiftKey ? "next" : "forward";

  if (shiftKey) return null;
  if (key === " ") return "toggle";
  if (key.toLowerCase() === "m") return repeat ? null : "mute";
  return null;
};
