import { Box } from "@mantine/core";
import { Suspense, lazy, memo, useEffect, useRef } from "react";

import { MobilePlayer } from "../components/MobilePlayer";
import { Player } from "../components/Player";
import { PlayerAudio } from "../components/PlayerAudio";
import { useIsMobile } from "../hooks/useIsMobile";
import { usePlayerUrl } from "../providers/Player";
import { usePlayerMode, useSetPlayerMode } from "../providers/PlayerMode";
import { useSettings } from "../providers/Settings";
import { usePlaybackService } from "../services/playback/usePlaybackService";

// The @videojs player stack is only needed for users who enable video
// mode — audio-only listening (the default) never touches it, so it
// shouldn't be in everyone's initial bundle.
const VideoPlayerContainer = lazy(() =>
  import("./VideoPlayer").then((m) => ({ default: m.VideoPlayerContainer })),
);

export const PlayerContainer = memo(() => {
  const isMobile = useIsMobile();
  const playerUrl = usePlayerUrl();
  const playerMode = usePlayerMode();
  const setPlayerMode = useSetPlayerMode();
  const settings = useSettings();
  const { fallback } = usePlaybackService();

  // A video played through the YouTube fallback (Invidious API failed)
  // has no audio source: show it in video mode, and go back to audio mode
  // as soon as a video plays normally again.
  const previousFallbackRef = useRef(fallback);
  useEffect(() => {
    if (fallback === "youtube") setPlayerMode("video");
    else if (previousFallbackRef.current === "youtube") setPlayerMode("audio");
    previousFallbackRef.current = fallback;
  }, [fallback, setPlayerMode]);

  if (!playerUrl && !fallback) return null;

  return (
    <Box style={{ zIndex: 4 }}>
      <PlayerAudio />
      {settings.videoMode && playerMode === "video" ? (
        <Suspense fallback={null}>
          <VideoPlayerContainer />
        </Suspense>
      ) : null}
      {isMobile ? <MobilePlayer /> : <Player />}
    </Box>
  );
});
