import { Flex, Slider } from "@mantine/core";
import { IconVolume, IconVolumeOff } from "@tabler/icons-react";
import { memo, useRef } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerState } from "../providers/Player";
import { audioController } from "../services/playback/audioController";
import { PlayerIconButton } from "./PlayerIconButton";
import classes from "./VolumeControl.module.css";

export const VolumeControl = memo(() => {
  const { volume } = usePlayerState();
  const { t } = useTranslation();
  // Volume to restore when unmuting.
  const lastVolumeRef = useRef(1);

  const muted = volume === 0;

  const handleToggleMute = () => {
    if (!muted) lastVolumeRef.current = volume;
    audioController.setVolume(muted ? lastVolumeRef.current : 0);
  };

  return (
    <Flex align="center" gap={4} className={classes.container}>
      <PlayerIconButton
        label={t(muted ? "player.unmute" : "player.mute")}
        onClick={handleToggleMute}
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
