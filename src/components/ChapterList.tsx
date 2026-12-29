import { ActionIcon, Flex, Text } from "@mantine/core";
import { IconRepeat, IconRepeatOnce } from "@tabler/icons-react";
import { type FC, type MouseEvent, memo } from "react";
import { useTranslation } from "react-i18next";

import {
  usePlayerState,
  usePlayerTime,
  usePlayerVideo,
} from "../providers/Player";
import { audioController } from "../services/playback/audioController";
import type { Chapter } from "../types/interfaces/Chapter";
import { displayTimeBySeconds } from "../utils/displayTimeBySeconds";

interface ChapterListProps {
  chapters: Chapter[];
}

export const ChapterList: FC<ChapterListProps> = memo(({ chapters }) => {
  // Only the list follows the playback time (~10x/second); each row just
  // gets a boolean, so rows only re-render when the current chapter
  // changes.
  const { currentTime } = usePlayerTime();
  const currentIndex =
    currentTime === null
      ? -1
      : chapters.findIndex(
          (chapter) =>
            currentTime >= chapter.startTime && currentTime < chapter.endTime,
        );

  return chapters.map((chapter, index) => (
    <ChapterItem
      key={chapter.startTime}
      chapter={chapter}
      isCurrent={index === currentIndex}
    />
  ));
});

interface ChapterItemProps {
  chapter: Chapter;
  isCurrent: boolean;
}

const ChapterItem: FC<ChapterItemProps> = memo(({ chapter, isCurrent }) => {
  const { t } = useTranslation();
  const { video } = usePlayerVideo();
  const playerState = usePlayerState();

  const isLooping = playerState.loopingChapter?.startTime === chapter.startTime;

  const handleJump = () => {
    // With another chapter on repeat, seeking here would land outside that
    // loop's bounds and the loop would immediately yank playback back to
    // its start. Move the repeat to this chapter instead, so jumping keeps
    // "repeat chapter" on but for the one just picked.
    if (playerState.loopingChapter && !isLooping) {
      audioController.setLoopingChapter(chapter);
    }
    audioController.seek(chapter.startTime);
    audioController.play();
  };

  const handleToggleLoop = (event: MouseEvent) => {
    // Sits inside the row, which jumps on click — toggling the loop
    // shouldn't also seek.
    event.stopPropagation();
    audioController.setLoopingChapter(isLooping ? null : chapter);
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
        borderRadius: "var(--mantine-radius-md)",
        background: isCurrent
          ? "var(--player-row-active, var(--mantine-color-default-hover))"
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
