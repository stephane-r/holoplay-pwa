import { IconRepeat, IconRepeatOnce } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerState } from "../providers/Player";
import { audioController } from "../services/playback/audioController";
import { PlayerIconButton } from "./PlayerIconButton";

interface ButtonRepeatProps {
  iconSize?: number;
}

export const ButtonRepeat: FC<ButtonRepeatProps> = memo(({ iconSize = 20 }) => {
  const playerState = usePlayerState();
  const { t } = useTranslation();

  const handleClick = () => {
    audioController.setRepeat(!playerState.repeat);
  };

  return (
    <PlayerIconButton
      label={t("player.repeat")}
      active={playerState.repeat}
      onClick={handleClick}
    >
      {playerState.repeat ? (
        <IconRepeatOnce size={iconSize} />
      ) : (
        <IconRepeat size={iconSize} />
      )}
    </PlayerIconButton>
  );
});
