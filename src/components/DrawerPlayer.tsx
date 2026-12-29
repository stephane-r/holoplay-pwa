import { Card, ScrollArea } from "@mantine/core";
import { memo } from "react";

import { usePlayerSurface } from "../hooks/usePlayerSurface";
import { usePlayerVideo } from "../providers/Player";
import { getArtworkUrl } from "../utils/getArtworkUrl";
import classes from "./DrawerPlayer.module.css";
import { PlayerBackground } from "./PlayerBackground";
import { PlayerDetails } from "./PlayerDetails";
import { PlayerList } from "./PlayerList";
import { PlayerLoadingOverlay } from "./PlayerLoadingOverlay";

// Side panel of very wide screens (see containers/DrawerPlayer).
export const DrawerPlayer = memo(() => {
  const surface = usePlayerSurface();
  const { video, thumbnailUrl } = usePlayerVideo();
  const artworkUrl = (video && getArtworkUrl(video)) ?? thumbnailUrl;

  return (
    <Card
      className={`${classes.card} ${surface.className}`}
      style={surface.style}
      radius={0}
      p={0}
    >
      <PlayerBackground />
      <div className={classes.player}>
        {artworkUrl ? (
          <img
            src={artworkUrl}
            alt={video?.title}
            className={classes.thumbnail}
          />
        ) : null}
        <PlayerDetails />
        <PlayerLoadingOverlay />
      </div>
      <ScrollArea className={classes.list} scrollbars="y">
        <PlayerList />
      </ScrollArea>
    </Card>
  );
});
