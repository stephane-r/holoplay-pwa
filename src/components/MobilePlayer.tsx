import {
  ActionIcon,
  Box,
  Divider,
  Slider,
  Space,
  Text,
  Title,
} from "@mantine/core";
import { IconChevronDown } from "@tabler/icons-react";
import { memo, useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import {
  SHEET_HANDLE_ATTRIBUTE,
  useBottomSheet,
} from "../hooks/useBottomSheet";
import { useCloseOnBack } from "../hooks/useCloseOnBack";
import { usePlayerTime, usePlayerVideo } from "../providers/Player";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import type { Video } from "../types/interfaces/Video";
import { ChapterList } from "./ChapterList";
import { DrawerPlayerVideo } from "./DrawerPlayer";
import classes from "./MobilePlayer.module.css";
import { PlayerActions } from "./PlayerActions";
import { PlayerBackground } from "./PlayerBackground";
import {
  type PlayerDrawerView,
  PlayerDrawerViewToggle,
} from "./PlayerDrawerViewToggle";
import { VideoList } from "./VideoList";

const getArtworkUrl = (video: Video) =>
  (
    video.videoThumbnails.find(
      (thumbnail) => thumbnail.quality === "maxresdefault",
    ) ?? video.videoThumbnails[0]
  )?.url;

// The mobile player is a single bottom sheet: collapsed it's the mini bar
// above the nav, expanded it's the full-screen player, and in between it
// follows the finger, with the artwork, title and progress bar morphing
// from one layout to the other. The gesture/animation engine lives in
// useBottomSheet; this component only lays out both states — every
// in-between frame is CSS driven by the sheet's `--p` variable (see
// MobilePlayer.module.css).
export const MobilePlayer = memo(() => {
  const [expanded, setExpanded] = useState(false);
  // The queue/chapters list sits below the fold of the expanded player:
  // no need to render it (potentially hundreds of rows) until the player
  // has been opened once.
  const [listMounted, setListMounted] = useState(false);
  const { video } = usePlayerVideo();
  const { t } = useTranslation();

  const handleSettle = useCallback((isExpanded: boolean) => {
    setExpanded(isExpanded);
    if (isExpanded) setListMounted(true);
  }, []);

  const {
    sheetRef,
    miniBarRef,
    scrollRef,
    miniArtRef,
    fullArtRef,
    headerRef,
    miniTitleRef,
    miniProgressRef,
    miniPlayRef,
    open,
    close,
    measure,
  } = useBottomSheet({ onSettle: handleSettle });

  useCloseOnBack(expanded, close);

  // The full-size layout changes with the video (title length, buttons…):
  // re-place the artwork for the new one.
  useEffect(() => {
    measure();
  }, [video?.videoId, measure]);

  const artworkUrl = video ? getArtworkUrl(video) : undefined;

  return createPortal(
    <div ref={sheetRef} className={classes.sheet} data-expanded={expanded}>
      <div className={classes.surface} />
      <PlayerBackground />

      {/* Collapsed layout — its title and progress bar fly onto the full
          player's, the rest fades out. */}
      <div
        ref={miniBarRef}
        className={classes.miniBar}
        onClick={open}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            open();
          }
        }}
        role="button"
        tabIndex={expanded ? -1 : 0}
        aria-label={t("player.title")}
        aria-hidden={expanded}
      >
        <div ref={miniProgressRef} className={classes.miniProgress}>
          <MiniProgress />
        </div>
        <div className={classes.miniContent}>
          <div ref={miniArtRef} className={classes.miniArtSlot} />
          <div ref={miniTitleRef} className={classes.miniTitle}>
            <Text size="sm" lineClamp={1}>
              {video?.title}
            </Text>
          </div>
          {/* Its buttons shouldn't also open the player. */}
          <Box
            ref={miniPlayRef}
            className={classes.miniPlay}
            onClick={(event) => event.stopPropagation()}
          >
            <PlayerActions showTrackNext={false} showTrackPrevious={false} />
          </Box>
        </div>
      </div>

      {/* Expanded layout — fades in as the sheet expands. */}
      <div className={classes.expanded} aria-hidden={!expanded}>
        <div ref={scrollRef} className={classes.scroll}>
          <div>
            {/* Full-bleed "stretchy header": stretches on pull-down,
                scrolls up slower than the content (parallax) and stays
                as a strip behind the header — see CSS. */}
            <div ref={fullArtRef} className={classes.fullArtSlot}>
              {artworkUrl ? (
                <img
                  src={artworkUrl}
                  alt={video?.title}
                  className={`${classes.artImage} ${classes.realArt}`}
                />
              ) : null}
            </div>
            <div className={classes.belowArt}>
              {video ? <DrawerPlayerVideo hideThumbnail /> : null}
              <Space h="xl" />
              <Divider />
              <Space h="xl" />
              {listMounted ? <PlayerList /> : null}
            </div>
          </div>
        </div>
        {/* Over the artwork, not above it: the image goes edge to edge. */}
        <div
          ref={headerRef}
          className={classes.header}
          {...{ [SHEET_HANDLE_ATTRIBUTE]: true }}
        >
          <span className={classes.handle} aria-hidden />
          <ActionIcon
            variant="transparent"
            c="white"
            onClick={close}
            aria-label={t("player.title")}
          >
            <IconChevronDown size={22} />
          </ActionIcon>
          <Title order={4} c="white">
            {t("player.title")}
          </Title>
        </div>
      </div>

      {/* The full player's title flying in from the mini bar's one. */}
      {video ? (
        <div className={classes.morphTitle} aria-hidden>
          <Text c="white">
            <strong>{video.title}</strong>
          </Text>
        </div>
      ) : null}

      {/* The artwork flying between its mini and full-size slots. */}
      {artworkUrl ? (
        <img
          src={artworkUrl}
          alt=""
          aria-hidden
          className={`${classes.artImage} ${classes.morphArt}`}
        />
      ) : null}
    </div>,
    document.body,
  );
});

const PlayerList = memo(() => {
  const [view, setView] = useState<PlayerDrawerView>("queue");
  const { queue: videos } = usePlaybackService();
  const { video } = usePlayerVideo();
  const { t } = useTranslation();

  const chapters = video?.chapters ?? [];

  return (
    <>
      {chapters.length > 0 ? (
        <PlayerDrawerViewToggle value={view} onChange={setView} />
      ) : (
        <Title order={3}>{t("player.queue")}</Title>
      )}
      <Space h="xl" />
      {view === "chapters" && chapters.length > 0 ? (
        <ChapterList chapters={chapters} />
      ) : (
        <VideoList videos={videos} />
      )}
    </>
  );
});

// Display only. Chapter loop and SponsorBlock run from the full player's
// PlayerProgress, which is now always mounted (just invisible while
// collapsed).
const MiniProgress = memo(() => {
  const playerTime = usePlayerTime();

  return (
    <Slider
      label={null}
      value={playerTime.percentage as number}
      mt="0"
      mb="0"
      size="xs"
      radius={0}
      styles={{
        thumb: { display: "none" },
      }}
    />
  );
});
