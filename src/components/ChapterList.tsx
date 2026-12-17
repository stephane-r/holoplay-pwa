import { ActionIcon, Flex, Text } from "@mantine/core";
import { IconRepeat, IconRepeatOnce } from "@tabler/icons-react";
import hexToRgba from "hex-to-rgba";
import { type FC, type MouseEvent, memo } from "react";
import { useTranslation } from "react-i18next";

import { useAudioElement } from "../hooks/useAudioElement";
import {
  usePlayerState,
  usePlayerTime,
  usePlayerVideo,
  useSetPlayerState,
} from "../providers/Player";
import type { Chapter } from "../types/interfaces/Chapter";
import { displayTimeBySeconds } from "../utils/displayTimeBySeconds";

interface ChapterListProps {
  chapters: Chapter[];
}

export const ChapterList: FC<ChapterListProps> = memo(({ chapters }) => {
  return chapters.map((chapter) => (
    <ChapterItem key={chapter.startTime} chapter={chapter} />
  ));
});

interface ChapterItemProps {
  chapter: Chapter;
}

const ChapterItem: FC<ChapterItemProps> = memo(({ chapter }) => {
  const { t } = useTranslation();
  const audioElement = useAudioElement();
  const { video, primaryColor } = usePlayerVideo();
  const playerTime = usePlayerTime();
  const playerState = usePlayerState();
  const setPlayerState = useSetPlayerState();

  const isCurrent =
    playerTime.currentTime !== null &&
    playerTime.currentTime >= chapter.startTime &&
    playerTime.currentTime < chapter.endTime;
  const isLooping = playerState.loopingChapter?.startTime === chapter.startTime;

  const handleJump = () => {
    if (!audioElement) return;
    // With another chapter on repeat, seeking here would land outside that
    // loop's bounds and useChapterLoop would immediately yank playback back
    // to its start. Move the repeat to this chapter instead, so jumping
    // keeps "repeat chapter" on but for the one just picked.
    if (playerState.loopingChapter && !isLooping) {
      setPlayerState((state) => ({ ...state, loopingChapter: chapter }));
    }
    audioElement.currentTime = chapter.startTime;
    audioElement.play();
  };

  const handleToggleLoop = (event: MouseEvent) => {
    // Sits inside the row, which jumps on click — toggling the loop
    // shouldn't also seek.
    event.stopPropagation();
    setPlayerState((state) => ({
      ...state,
      loopingChapter: isLooping ? null : chapter,
    }));
  };

  return (
    // Not an UnstyledButton: the repeat ActionIcon below is a <button>
    // too, and a button nested in a button is invalid HTML — browsers
    // (mobile ones especially) then route taps inconsistently between them.
    <Flex
      role="button"
      tabIndex={0}
      onClick={handleJump}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleJump();
        }
      }}
      align="center"
      gap="md"
      p="sm"
      style={{
        cursor: "pointer",
        background: isCurrent
          ? hexToRgba(primaryColor?.color as string, "0.6")
          : undefined,
      }}
    >
      <Text size="sm" c="dimmed" style={{ flexShrink: 0 }}>
        {displayTimeBySeconds(chapter.startTime, video?.lengthSeconds)}
      </Text>
      <Text size="sm" lineClamp={1} style={{ flex: 1 }}>
        {isCurrent ? <strong>{chapter.title}</strong> : chapter.title}
      </Text>
      <ActionIcon
        variant={isLooping ? "filled" : "subtle"}
        radius="md"
        onClick={handleToggleLoop}
        // Enter/Space would otherwise bubble up to the row and also jump.
        onKeyDown={(event) => event.stopPropagation()}
        title={t("player.chapters.repeat")}
      >
        {isLooping ? <IconRepeatOnce size={16} /> : <IconRepeat size={16} />}
      </ActionIcon>
    </Flex>
  );
});
