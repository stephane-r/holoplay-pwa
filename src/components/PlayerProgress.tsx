import { Box, Flex, Slider, Text } from "@mantine/core";
import { memo } from "react";

import { useDevices } from "../hooks/useDevices";
import { usePlayerTime } from "../providers/Player";
import { audioController } from "../services/playback/audioController";
import { SponsorBlockBar } from "./SponsorBlockBar";

export const PlayerProgress = memo(() => {
  const playerTime = usePlayerTime();
  const { isLarge } = useDevices();

  // SponsorBlock skips and chapter loops run in AudioController, whatever
  // player layout is mounted (they used to live here, so they only worked
  // while some layout happened to render this bar).
  const handleChangeEnd = (percentage: number) => {
    audioController.seekToPercentage(percentage);
  };

  return (
    <Flex align="center" gap={isLarge ? "xl" : "md"} style={{ flex: 1 }}>
      <Text size="xs" c="white">
        {String(playerTime.formatedCurrentTime ?? "00:00")}
      </Text>
      <Box pos="relative" style={{ flex: 1 }}>
        <Slider
          label={null}
          value={playerTime.percentage as number}
          onChangeEnd={handleChangeEnd}
          size="xs"
        />
        <SponsorBlockBar />
      </Box>
      <Text size="xs" c="white">
        {String(playerTime.duration ?? "00:00")}
      </Text>
    </Flex>
  );
});
