import { playbackService } from "../services/playback";
import { usePlaybackService } from "../services/playback/usePlaybackService";

// Audio vs video (YouTube embed) mode is owned by PlaybackService, which
// also switches it for the YouTube fallback and keeps the audio element in
// step (paused while the embed plays, resumed at the embed's position).
export const usePlayerMode = () => usePlaybackService().mode;
export const useSetPlayerMode = () => playbackService.setMode;
