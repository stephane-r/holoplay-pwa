import { Box } from "@mantine/core";
import { useDocumentTitle, useHotkeys } from "@mantine/hooks";
import { Suspense, lazy, memo } from "react";

import { MobilePlayer } from "../components/MobilePlayer";
import { Player } from "../components/Player";
import { useIsMobile } from "../hooks/useIsMobile";
import { usePlayerUrl, usePlayerVideo } from "../providers/Player";
import { usePlayerMode } from "../providers/PlayerMode";
import { useSettings } from "../providers/Settings";
import { playbackService } from "../services/playback";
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
  const settings = useSettings();
  const { fallback } = usePlaybackService();
  const { video } = usePlayerVideo();

  // Set in one place (both player layouts used to set it, differently).
  useDocumentTitle(video?.title ? `${video.title} - HoloPlay` : "HoloPlay");
  // Ignored in video mode (see togglePlayPause): it used to start the
  // hidden audio on top of the embed.
  useHotkeys([["space", playbackService.togglePlayPause]]);

  if (!playerUrl && !fallback) return null;

  return (
    <Box style={{ zIndex: 4 }}>
      {settings.videoMode && playerMode === "video" ? (
        <Suspense fallback={null}>
          <VideoPlayerContainer />
        </Suspense>
      ) : null}
      {isMobile ? <MobilePlayer /> : <Player />}
    </Box>
  );
});
