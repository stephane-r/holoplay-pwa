import type { CSSProperties } from "react";

import classes from "../components/PlayerSurface.module.css";
import { usePlayerVideo } from "../providers/Player";
import { getPlayerBackground } from "../utils/playerColor";

// Class and style making an element a "player surface": provides the
// `--player-bg` colour, taken from the artwork (see PlayerSurface.module.css).
export const usePlayerSurface = () => {
  const { primaryColor } = usePlayerVideo();

  return {
    className: classes.surface,
    // To add for a background going down to a darker shade.
    gradientClassName: classes.gradient,
    style: {
      "--player-bg": getPlayerBackground(primaryColor),
    } as CSSProperties,
  };
};
