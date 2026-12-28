import {
  type FC,
  type PropsWithChildren,
  useEffect,
  useSyncExternalStore,
} from "react";

import { useRemotePlay } from "../hooks/useRemotePlay";
import { initialPlayerVideoState } from "../services/playback";
import { audioController } from "../services/playback/audioController";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import { useSettings } from "./Settings";

// Playback state lives in two external stores — PlaybackService (what
// plays) and AudioController (the <audio> element: paused, time, volume…)
// — read through the hooks below. This provider only restores the saved
// volume and runs remote play.
export const PlayerProvider: FC<PropsWithChildren> = ({ children }) => {
  const settings = useSettings();

  useEffect(() => {
    audioController.setVolume(settings.volume, { persist: false });
    // Restored once: later changes come from the player itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {children}
      <RemotePlayHook />
    </>
  );
};

const RemotePlayHook = () => {
  useRemotePlay();
  return null;
};

export const usePlayerUrl = () => usePlaybackService().url;
export const usePlayerVideo = () =>
  usePlaybackService().video ?? initialPlayerVideoState;
export const usePlayerState = () =>
  useSyncExternalStore(
    audioController.subscribeState,
    audioController.getState,
  );
export const usePlayerTime = () =>
  useSyncExternalStore(audioController.subscribeTime, audioController.getTime);
