import { IconArrowsDiagonal } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerMode } from "../providers/PlayerMode";
import { PlayerIconButton } from "./PlayerIconButton";

interface ButtonExpandPlayerProps {
  onClick: () => void;
}

export const ButtonExpandPlayer: FC<ButtonExpandPlayerProps> = memo(
  ({ onClick }) => {
    const playerMode = usePlayerMode();
    const { t } = useTranslation();

    return (
      <PlayerIconButton
        label={t("player.expand")}
        // The full-screen view would cover the floating video.
        disabled={playerMode === "video"}
        onClick={onClick}
      >
        <IconArrowsDiagonal size={20} />
      </PlayerIconButton>
    );
  },
);
