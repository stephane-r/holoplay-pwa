import { useEffect, useEffectEvent } from "react";

import { playbackService } from "../services/playback";
import { audioController } from "../services/playback/audioController";
import { getPlaybackShortcut } from "../utils/playbackShortcut";

export const SHORTCUT_SEEK_SECONDS = 5;

const TEXT_FIELDS = "input, textarea, select, [contenteditable='true']";

// Elements with their own use for these keys.
const SPACE_TARGETS =
  "button, summary, [role='button'], [role='tab'], [role='switch']";
const ARROW_TARGETS = "[role='slider'], [role='tab'], [role='radio']";

// An open menu or modal takes the keyboard, except the ones that are part of
// the player.
const isKeyboardTaken = () =>
  document.querySelector("[role='menu'], [role='listbox']") !== null ||
  [...document.querySelectorAll("[aria-modal='true']")].some(
    (modal) => !modal.querySelector("[data-play-pause], [data-player-queue]"),
  );

/**
 * Playback from the keyboard, anywhere in the app. Listens before the focused
 * element does: after a click on a video or a button, that element keeps the
 * focus and Space would press it again instead of pausing. It still does when
 * it was reached with the keyboard.
 */
export const usePlaybackShortcuts = (onHelp: () => void) => {
  const handleHelp = useEffectEvent(onHelp);

  useEffect(() => {
    let focusedByPointer = false;

    const handlePointerDown = () => {
      focusedByPointer = true;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") focusedByPointer = false;

      const shortcut = getPlaybackShortcut(event);
      const target = event.target instanceof Element ? event.target : null;
      if (!shortcut || target?.closest(TEXT_FIELDS) || isKeyboardTaken()) {
        return;
      }

      if (shortcut === "help") {
        event.preventDefault();
        handleHelp();
        return;
      }

      // Nothing to control, or the YouTube embed, which has its own controls.
      const { url, mode } = playbackService.getSnapshot();
      if (!url || mode === "video") return;

      if (shortcut === "toggle") {
        const pressed = target?.closest(SPACE_TARGETS);
        if (pressed && !focusedByPointer) return;
        // Some browsers press a button when Space is released.
        if (pressed instanceof HTMLElement) pressed.blur();
      } else if (shortcut !== "mute" && target?.closest(ARROW_TARGETS)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      switch (shortcut) {
        case "backward":
        case "forward":
          audioController.seek(
            audioController.getPosition() +
              (shortcut === "forward" ? 1 : -1) * SHORTCUT_SEEK_SECONDS,
          );
          break;
        case "mute":
          audioController.toggleMute();
          break;
        // Held down, these would fire many times over.
        case "toggle":
          if (!event.repeat) playbackService.togglePlayPause();
          break;
        case "previous":
          if (!event.repeat) playbackService.previous();
          break;
        case "next":
          if (!event.repeat) playbackService.next();
          break;
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);
};
