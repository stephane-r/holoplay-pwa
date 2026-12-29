import { ActionIcon, Box, Space, Text, Title } from "@mantine/core";
import { IconChevronDown } from "@tabler/icons-react";
import {
  type FC,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import {
  SHEET_HANDLE_ATTRIBUTE,
  type SwipeDirection,
  useBottomSheet,
} from "../hooks/useBottomSheet";
import { useCloseOnBack } from "../hooks/useCloseOnBack";
import { usePlayerSurface } from "../hooks/usePlayerSurface";
import {
  usePlayerState,
  usePlayerTime,
  usePlayerVideo,
} from "../providers/Player";
import { playbackService } from "../services/playback";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import type { Video } from "../types/interfaces/Video";
import { getArtworkUrl } from "../utils/getArtworkUrl";
import { ChapterMarks } from "./ChapterMarks";
import classes from "./MobilePlayer.module.css";
import { PlayerActions } from "./PlayerActions";
import { PlayerBackground } from "./PlayerBackground";
import { PlayerDetails } from "./PlayerDetails";
import detailsClasses from "./PlayerDetails.module.css";
import { PlayerList } from "./PlayerList";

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
  const { queue, previousVideoId, nextVideoId, loadingVideoId, mode } =
    usePlaybackService();
  const surface = usePlayerSurface();
  const { t } = useTranslation();

  const handleSettle = useCallback((isExpanded: boolean) => {
    setExpanded(isExpanded);
    if (isExpanded) setListMounted(true);
  }, []);

  const canSwipe = (direction: SwipeDirection) =>
    // Like the buttons: not while the video plays, nor while already
    // changing track.
    mode === "audio" &&
    !loadingVideoId &&
    Boolean(direction === "next" ? nextVideoId : previousVideoId);

  const handleSwipe = (direction: SwipeDirection) => {
    // Not `playbackService.previous`, which may only restart the current
    // track: the swipe showed the previous one's title.
    const videoId = direction === "next" ? nextVideoId : previousVideoId;
    if (videoId) playbackService.play(videoId);
  };

  const {
    sheetRef,
    miniBarRef,
    scrollRef,
    miniArtRef,
    fullArtRef,
    headerRef,
    miniTextRef,
    miniTitleRef,
    miniProgressRef,
    miniPlayRef,
    open,
    close,
    measure,
    resetSwipe,
  } = useBottomSheet({
    onSettle: handleSettle,
    canSwipe,
    onSwipe: handleSwipe,
  });

  // The track swiped to is now the current one (or failed to load): its
  // title takes its normal place, before the browser paints.
  useLayoutEffect(() => {
    if (!loadingVideoId) resetSwipe();
  }, [loadingVideoId, video?.videoId, resetSwipe]);

  useCloseOnBack(expanded, close);

  // The full-size layout changes with the video (title length, buttons…):
  // re-place the artwork for the new one.
  useEffect(() => {
    measure();
  }, [video?.videoId, measure]);

  const artworkUrl = video ? getArtworkUrl(video) : undefined;

  return createPortal(
    <div
      ref={sheetRef}
      className={`${classes.sheet} ${surface.className}`}
      style={surface.style}
      data-expanded={expanded}
    >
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
        <div className={classes.miniContent}>
          <div ref={miniArtRef} className={classes.miniArtSlot} />
          <div ref={miniTextRef} className={classes.miniText}>
            <div className={classes.miniSwipe}>
              <div ref={miniTitleRef} className={classes.miniTitle}>
                <Text inherit lineClamp={1}>
                  {video?.title}
                </Text>
              </div>
              <Text
                size="xs"
                c="dimmed"
                lineClamp={1}
                className={classes.miniFade}
              >
                {video?.author}
              </Text>
              <SwipePreview
                direction="previous"
                video={queue.find((item) => item.videoId === previousVideoId)}
              />
              <SwipePreview
                direction="next"
                video={queue.find((item) => item.videoId === nextVideoId)}
              />
            </div>
          </div>
          {/* Its buttons shouldn't also open the player. */}
          <Box
            ref={miniPlayRef}
            className={classes.miniPlay}
            onClick={(event) => event.stopPropagation()}
          >
            <PlayerActions
              size="sm"
              showTrackNext={false}
              showTrackPrevious={false}
            />
          </Box>
          <Box
            className={`${classes.miniFade} ${classes.miniNext}`}
            onClick={(event) => event.stopPropagation()}
          >
            <PlayerActions
              size="sm"
              showPlayPause={false}
              showTrackPrevious={false}
            />
          </Box>
        </div>
        <div ref={miniProgressRef} className={classes.miniProgress}>
          <MiniProgress />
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
              <PlayerDetails compact />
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
          <Text className={detailsClasses.title} lineClamp={3}>
            {video.title}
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
      {artworkUrl ? <div aria-hidden className={classes.morphFade} /> : null}
    </div>,
    document.body,
  );
});

interface SwipePreviewProps {
  direction: SwipeDirection;
  video: Video | undefined;
}

// The neighbouring track's title, brought in by swiping the mini bar.
const SwipePreview: FC<SwipePreviewProps> = memo(({ direction, video }) =>
  video ? (
    <div
      className={classes.swipePreview}
      data-direction={direction}
      aria-hidden
    >
      <Text size="sm" fw={600} lh={1.4} lineClamp={1}>
        {video.title}
      </Text>
      <Text size="xs" c="dimmed" lineClamp={1}>
        {video.author}
      </Text>
    </div>
  ) : null,
);

// Display only: flies onto the full player's progress bar.
const MiniProgress = memo(() => {
  const { percentage } = usePlayerTime();
  const { live } = usePlayerState();

  return (
    <div className={classes.miniTrack}>
      <div
        className={classes.miniTrackBar}
        style={{ width: `${live ? 100 : (percentage ?? 0)}%` }}
      />
      <ChapterMarks />
    </div>
  );
});
