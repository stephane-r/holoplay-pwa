import { DragOverlay } from "@dnd-kit/core";
import { type FC, memo, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { useReorderPlaylist } from "../hooks/useReorderPlaylist";
import type { CardVideo } from "../types/interfaces/Card";
import { getTrackIds } from "../utils/trackIds";
import { DragGrip, SortableItem, SortableList } from "./SortableList";
import { TrackList } from "./TrackList";
import classes from "./TrackList.module.css";
import { TrackRow, type TrackRowProps } from "./TrackRow";

interface SortableTrackListProps {
  videos: CardVideo[];
  playlistId: number;
}

// TrackList of one of the user's playlists: its rows can be dragged.
export const SortableTrackList: FC<SortableTrackListProps> = memo(
  ({ videos: savedVideos, playlistId }) => {
    const { videos, move } = useReorderPlaylist(playlistId, savedVideos);
    const ids = useMemo(() => getTrackIds(videos), [videos]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const activeIndex = activeId === null ? -1 : ids.indexOf(activeId);

    const getRowProps = (index: number): TrackRowProps => ({
      video: videos[index],
      index,
      queue: videos,
      playlistId,
    });

    return (
      <SortableList
        ids={ids}
        getTitle={(index) => videos[index]?.title ?? ""}
        onMove={move}
        onActiveChange={setActiveId}
      >
        <TrackList
          videos={videos}
          renderRow={(index, id) => (
            <SortableItem
              id={id}
              title={videos[index].title}
              className={classes.sortable}
            >
              {(handle) => (
                <TrackRow
                  {...getRowProps(index)}
                  handle={handle}
                  onMoveUp={
                    index > 0 ? () => move(index, index - 1) : undefined
                  }
                  onMoveDown={
                    index < videos.length - 1
                      ? () => move(index, index + 1)
                      : undefined
                  }
                />
              )}
            </SortableItem>
          )}
        />
        {/* The row itself is unmounted if the list scrolls far enough. */}
        {createPortal(
          <DragOverlay>
            {activeIndex >= 0 ? (
              <TrackRow
                {...getRowProps(activeIndex)}
                dragged
                handle={<DragGrip />}
              />
            ) : null}
          </DragOverlay>,
          document.body,
        )}
      </SortableList>
    );
  },
);
