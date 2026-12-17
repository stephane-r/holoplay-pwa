import { Box } from "@mantine/core";
import { memo, useMemo } from "react";

import { usePlayerTime, usePlayerVideo } from "../providers/Player";
import { useSettings } from "../providers/Settings";
import classes from "./SponsorBlockBar.module.css";

const toPercent = (seconds: number, duration: number) =>
  Math.min(Math.max((100 * seconds) / duration, 0), 100);

export const SponsorBlockBar = memo(() => {
  const settings = useSettings();
  const { sponsorBlockSegments } = usePlayerVideo();
  const { audioDuration } = usePlayerTime();

  // Each segment is placed at its own offset: the previous version chained
  // widths with gap fillers, which put the first segment at 0% whatever
  // its start, and broke on unsorted or overlapping segments.
  const segments = useMemo(() => {
    if (!sponsorBlockSegments || !audioDuration) return null;

    return sponsorBlockSegments.map((segment) => {
      const left = toPercent(segment.startTime, audioDuration);
      const right = toPercent(segment.endTime, audioDuration);
      return {
        key: segment.UUID ?? `${segment.startTime}-${segment.endTime}`,
        left,
        width: Math.max(right - left, 0),
      };
    });
  }, [sponsorBlockSegments, audioDuration]);

  if (!settings.sponsorBlock || !segments) {
    return null;
  }

  return (
    <Box className={classes.container}>
      {segments.map(({ key, left, width }) => (
        <div
          key={key}
          className={classes.segment}
          style={{ left: `${left}%`, width: `${width}%` }}
        />
      ))}
    </Box>
  );
});
