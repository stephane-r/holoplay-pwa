import { Box, Flex, Slider, Text } from "@mantine/core";
import {
  type KeyboardEvent,
  type PointerEvent,
  memo,
  useCallback,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

import {
  usePlayerState,
  usePlayerTime,
  usePlayerVideo,
} from "../providers/Player";
import { audioController } from "../services/playback/audioController";
import { displayTimeBySeconds } from "../utils/displayTimeBySeconds";
import { findChapter } from "../utils/findChapter";
import { ChapterMarks } from "./ChapterMarks";
import classes from "./PlayerProgress.module.css";
import { SponsorBlockBar } from "./SponsorBlockBar";

// In percent: fine enough for the thumb to glide under the pointer (Mantine's
// default of 1 moves it by visible notches).
const DRAG_STEP = 0.01;

// The slider's inline padding, on each side (`size="sm"`).
const TRACK_PADDING = 6;

const KEYBOARD_SEEK_SECONDS = 5;

const KEYBOARD_DIRECTIONS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};

// Mantine's arrow keys move by one step, far too little here: handled in the
// capture phase, before the slider sees them.
const handleKeyDownCapture = (event: KeyboardEvent) => {
  const direction = KEYBOARD_DIRECTIONS[event.key];
  if (!direction) return;
  event.preventDefault();
  event.stopPropagation();
  audioController.seek(
    audioController.getPosition() + direction * KEYBOARD_SEEK_SECONDS,
  );
};

export const PlayerProgress = memo(() => {
  const { live } = usePlayerState();
  return live ? <LiveProgress /> : <TrackProgress />;
});

const LiveProgress = memo(() => {
  const { t } = useTranslation();

  return (
    <div className={classes.live}>
      <span className={classes.liveBar} aria-hidden />
      <span className={classes.liveBadge}>{t("player.live")}</span>
    </div>
  );
});

const TrackProgress = memo(() => {
  const playerTime = usePlayerTime();
  const { audioDuration } = playerTime;
  const { video } = usePlayerVideo();

  // Position being dragged to (null at rest): the thumb follows the pointer
  // instead of the playback, which only jumps on release.
  const [dragValue, setDragValue] = useState<number | null>(null);
  const dragValueRef = useRef<number | null>(null);

  // Position under the mouse (null when not hovering), previewed before
  // clicking. Touch has no hover: it only gets the bubble while dragging.
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const trackWidth = width - 2 * TRACK_PADDING;
    if (trackWidth <= 0) return;
    const ratio = (event.clientX - left - TRACK_PADDING) / trackWidth;
    setHoverValue(100 * Math.min(Math.max(ratio, 0), 1));
  };

  const handleChange = useCallback((percentage: number) => {
    dragValueRef.current = percentage;
    setDragValue(percentage);
  }, []);

  // SponsorBlock skips and chapter loops run in AudioController, whatever
  // player layout is mounted (they used to live here, so they only worked
  // while some layout happened to render this bar).
  //
  // Mantine reports moves from an animation frame, so on a very short click
  // the end can come before the change. Waiting for the next frame ensures
  // the clicked position is known, and that no late change leaves the thumb
  // stuck.
  const handleChangeEnd = useCallback(() => {
    requestAnimationFrame(() => {
      const target = dragValueRef.current;
      dragValueRef.current = null;
      if (target !== null) audioController.seekToPercentage(target);
      setDragValue(null);
    });
  }, []);

  const percentage = dragValue ?? playerTime.percentage ?? 0;

  // Nothing to aim at until the duration is known.
  const targetValue = audioDuration ? (dragValue ?? hoverValue) : null;
  const targetSeconds =
    targetValue !== null && audioDuration
      ? (targetValue * audioDuration) / 100
      : null;
  const targetChapter =
    targetSeconds !== null
      ? findChapter(video?.chapters ?? [], targetSeconds)
      : undefined;

  return (
    <Flex align="center" gap="md" style={{ flex: 1, minWidth: 0 }}>
      <Text size="sm" c="white" className={classes.time}>
        {String(playerTime.formatedCurrentTime ?? "00:00")}
      </Text>
      <Box
        className={classes.wrapper}
        __vars={{
          "--position": String(percentage / 100),
          "--target": String((targetValue ?? 0) / 100),
        }}
        data-seeking={dragValue !== null || undefined}
        onKeyDownCapture={handleKeyDownCapture}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverValue(null)}
      >
        <Slider
          classNames={{
            root: classes.root,
            trackContainer: classes.trackContainer,
            track: classes.track,
            bar: classes.bar,
            thumb: classes.thumb,
          }}
          label={null}
          value={percentage}
          onChange={handleChange}
          onChangeEnd={handleChangeEnd}
          step={DRAG_STEP}
          size="sm"
          color="white"
        />
        <SponsorBlockBar />
        <div className={classes.chapterMarks}>
          <ChapterMarks />
        </div>
        {targetSeconds !== null && audioDuration ? (
          <>
            {dragValue === null ? <div className={classes.preview} /> : null}
            <div
              className={classes.targetTime}
              data-with-chapter={targetChapter ? true : undefined}
              aria-hidden
            >
              {targetChapter ? (
                <div className={classes.targetChapter}>
                  {targetChapter.title}
                </div>
              ) : null}
              {displayTimeBySeconds(targetSeconds, audioDuration)}
            </div>
          </>
        ) : null}
      </Box>
      <Text size="sm" c="white" className={classes.time}>
        {String(playerTime.duration ?? "00:00")}
      </Text>
    </Flex>
  );
});
