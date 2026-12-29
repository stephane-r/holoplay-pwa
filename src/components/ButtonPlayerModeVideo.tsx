import { Menu } from "@mantine/core";
import { IconVideo } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerMode, useSetPlayerMode } from "../providers/PlayerMode";
import { PlayerIconButton } from "./PlayerIconButton";

interface ButtonPlayerModeVideoProps {
  iconSize?: number;
  render: "menu" | "button";
}

export const ButtonPlayerModeVideo: FC<ButtonPlayerModeVideoProps> = memo(
  ({ iconSize = 20, render = "button" }) => {
    const setPlayerMode = useSetPlayerMode();
    const playerMode = usePlayerMode();
    const { t } = useTranslation();

    const handleClick = () => {
      // Pauses the audio and starts the embed where it was.
      setPlayerMode("video");
    };

    if (render === "menu") {
      return (
        <Menu.Item onClick={handleClick} leftSection={<IconVideo size={18} />}>
          {t("video.mode")}
        </Menu.Item>
      );
    }

    return (
      <PlayerIconButton
        onClick={handleClick}
        label={t("video.mode")}
        caption={t("player.video")}
        active={playerMode === "video"}
      >
        <IconVideo size={iconSize} />
      </PlayerIconButton>
    );
  },
);
