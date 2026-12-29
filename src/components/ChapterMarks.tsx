import { memo } from "react";

import { usePlayerTime, usePlayerVideo } from "../providers/Player";
import classes from "./ChapterMarks.module.css";

// Gaps cut in the progress bar at each chapter's start, so that it reads as
// one segment per chapter. Fills its positioned parent.
export const ChapterMarks = memo(() => {
  const { video } = usePlayerVideo();
  const { audioDuration } = usePlayerTime();

  if (!video?.chapters?.length || !audioDuration) return null;

  return (
    <div className={classes.container} aria-hidden>
      {video.chapters
        .filter(({ startTime }) => startTime > 0 && startTime < audioDuration)
        .map(({ startTime }) => (
          <div
            key={startTime}
            className={classes.mark}
            style={{ left: `${(100 * startTime) / audioDuration}%` }}
          />
        ))}
    </div>
  );
});
