import { memo } from "react";

import { usePlayerState } from "../providers/Player";
import classes from "./Equalizer.module.css";

// Marks the current track in a list; moves while it plays.
export const Equalizer = memo(() => {
  const { paused } = usePlayerState();

  return (
    <span className={classes.container} data-paused={paused} aria-hidden>
      <span />
      <span />
      <span />
    </span>
  );
});
