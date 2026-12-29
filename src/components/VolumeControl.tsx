import { Flex, Slider } from "@mantine/core";
import { IconVolume, IconVolumeOff } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerState } from "../providers/Player";
import { audioController } from "../services/playback/audioController";
import { PlayerIconButton } from "./PlayerIconButton";
import classes from "./VolumeControl.module.css";

export const VolumeControl = memo(() => {
  const { volume } = usePlayerState();
  const { t } = useTranslation();
  const muted = volume === 0;

  return (
    <Flex align="center" gap={4} className={classes.container}>
      <PlayerIconButton
        label={t(muted ? "player.unmute" : "player.mute")}
        onClick={() => audioController.toggleMute()}
      >
        {muted ? <IconVolumeOff size={20} /> : <IconVolume size={20} />}
      </PlayerIconButton>
      <Slider
        className={classes.slider}
        classNames={{ thumb: classes.thumb }}
        size="xs"
        color="white"
        label={null}
        thumbLabel={t("player.volume")}
        value={Math.round(volume * 100)}
        onChange={(value) => audioController.setVolume(value / 100)}
      />
    </Flex>
  );
});
