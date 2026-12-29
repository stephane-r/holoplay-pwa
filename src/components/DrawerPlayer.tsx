import { Card, ScrollArea } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { memo } from "react";

import { usePlayerSurface } from "../hooks/usePlayerSurface";
import { usePlayerVideo } from "../providers/Player";
import { getArtworkUrl } from "../utils/getArtworkUrl";
import { ButtonExpandPlayer } from "./ButtonExpandPlayer";
import classes from "./DrawerPlayer.module.css";
import { NowPlaying } from "./NowPlaying";
import { PlayerBackground } from "./PlayerBackground";
import { PlayerDetails } from "./PlayerDetails";
import { PlayerList } from "./PlayerList";
import { PlayerLoadingOverlay } from "./PlayerLoadingOverlay";

// Side panel of very wide screens (see containers/DrawerPlayer).
export const DrawerPlayer = memo(() => {
  const surface = usePlayerSurface();
  const [expanded, { open, close }] = useDisclosure(false);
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
        <div className={classes.expand}>
          <ButtonExpandPlayer onClick={open} />
        </div>
        <PlayerDetails />
        <PlayerLoadingOverlay />
      </div>
      <ScrollArea className={classes.list} scrollbars="y">
        <PlayerList />
      </ScrollArea>
      <NowPlaying opened={expanded} onClose={close} />
    </Card>
  );
});
