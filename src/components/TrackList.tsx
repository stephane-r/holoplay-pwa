import { type FC, type ReactNode, memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Virtuoso } from "react-virtuoso";

import { useScrollParent } from "../providers/ScrollParent";
import type { PlaylistId } from "../services/playback";
import type { CardVideo } from "../types/interfaces/Card";
import { getTrackIds } from "../utils/trackIds";
import classes from "./TrackList.module.css";
import { TrackRow } from "./TrackRow";

interface TrackListProps {
  videos: CardVideo[];
  playlistId?: PlaylistId;
  // Replaces the plain rows (see SortableTrackList).
  renderRow?: (index: number, id: string) => ReactNode;
}

// A playlist's videos, one per row. Only the rows on screen, and some around,
// are mounted.
export const TrackList: FC<TrackListProps> = memo(
  ({ videos, playlistId, renderRow }) => {
    const scrollParent = useScrollParent();
    const { t } = useTranslation();
    const ids = useMemo(() => getTrackIds(videos), [videos]);

    // `null` only until AppContent's ref resolves, right after first mount.
    if (!scrollParent) return null;

    return (
      <div role="list" aria-label={t("playlist.tracks")}>
        <Virtuoso
          customScrollParent={scrollParent}
          totalCount={videos.length}
          computeItemKey={(index) => ids[index] ?? index}
          // A touch drag stops if the row it started from is unmounted: keeps
          // it further away than in other lists.
          increaseViewportBy={1500}
          itemContent={(index) => (
            <div role="listitem" className={classes.item}>
              {renderRow ? (
                renderRow(index, ids[index])
              ) : (
                <TrackRow
                  video={videos[index]}
                  index={index}
                  queue={videos}
                  playlistId={playlistId}
                />
              )}
            </div>
          )}
        />
      </div>
    );
  },
);
