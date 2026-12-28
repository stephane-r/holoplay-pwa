import { ActionIcon } from "@mantine/core";
import { IconRepeat, IconRepeatOnce } from "@tabler/icons-react";
import { type FC, memo } from "react";

import { usePlayerState } from "../providers/Player";
import { audioController } from "../services/playback/audioController";

interface ButtonRepeatProps {
  iconSize?: number;
}

export const ButtonRepeat: FC<ButtonRepeatProps> = memo(({ iconSize }) => {
  const playerState = usePlayerState();

  const handleClick = () => {
    audioController.setRepeat(!playerState.repeat);
  };

  return (
    <ActionIcon color="transparent" onClick={handleClick} title="Repeat">
      {playerState.repeat ? (
        <IconRepeatOnce size={iconSize ?? undefined} />
      ) : (
        <IconRepeat size={iconSize ?? undefined} />
      )}
    </ActionIcon>
  );
});
