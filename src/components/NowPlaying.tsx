import { Modal, ScrollArea } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { IconChevronDown } from "@tabler/icons-react";
import { type FC, memo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { useCloseOnBack } from "../hooks/useCloseOnBack";
import { usePlayerSurface } from "../hooks/usePlayerSurface";
import { usePlayerVideo } from "../providers/Player";
import { usePlayerMode } from "../providers/PlayerMode";
import { getArtworkUrl } from "../utils/getArtworkUrl";
import classes from "./NowPlaying.module.css";
import { PlayerDetails } from "./PlayerDetails";
import { PlayerIconButton } from "./PlayerIconButton";
import { PlayerList } from "./PlayerList";

interface NowPlayingProps {
  opened: boolean;
  onClose: () => void;
}

// Full-screen player of the desktop layout: artwork and controls on one
// side, queue and chapters on the other.
export const NowPlaying: FC<NowPlayingProps> = memo(({ opened, onClose }) => {
  const { video, thumbnailUrl } = usePlayerVideo();
  const playerMode = usePlayerMode();
  const surface = usePlayerSurface();
  const reducedMotion = useReducedMotion();
  const { pathname, search } = useLocation();
  const { t } = useTranslation();

  useCloseOnBack(opened, onClose);

  // Going to another page (the channel's, from the author's name). Not done
  // in the click handler: closing before the router has updated the history
  // would undo the navigation (see useCloseOnBack).
  useEffect(() => {
    onClose();
  }, [pathname, search, onClose]);

  // The video plays in a floating frame, which this view would cover.
  useEffect(() => {
    if (playerMode === "video") onClose();
  }, [playerMode, onClose]);

  const artworkUrl = (video && getArtworkUrl(video)) ?? thumbnailUrl;

  return (
    <Modal.Root
      opened={opened}
      onClose={onClose}
      fullScreen
      padding={0}
      transitionProps={{
        transition: "slide-up",
        duration: reducedMotion ? 0 : 280,
      }}
    >
      <Modal.Content
        aria-label={t("player.title")}
        className={`${surface.className} ${surface.gradientClassName}`}
        style={surface.style}
      >
        <Modal.Body className={classes.body}>
          <div className={classes.header}>
            <PlayerIconButton label={t("player.collapse")} onClick={onClose}>
              <IconChevronDown size={26} />
            </PlayerIconButton>
          </div>
          <div className={classes.columns}>
            <div className={classes.player}>
              {artworkUrl ? (
                <img
                  src={artworkUrl}
                  alt={video?.title}
                  className={classes.artwork}
                />
              ) : null}
              <PlayerDetails />
            </div>
            <ScrollArea
              className={classes.list}
              scrollbars="y"
              offsetScrollbars
            >
              <PlayerList />
            </ScrollArea>
          </div>
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
});
