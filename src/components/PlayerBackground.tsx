import { Box } from "@mantine/core";
import { memo } from "react";

import classes from "./PlayerBackground.module.css";

// Must be inside a player surface (see usePlayerSurface).
export const PlayerBackground = memo(() => (
  <Box className={classes.background} />
));
