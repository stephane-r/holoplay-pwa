import {
  type Announcements,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  type Modifier,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { UnstyledButton } from "@mantine/core";
import { IconGripVertical } from "@tabler/icons-react";
import { type FC, memo, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useReorderPlaylist } from "../hooks/useReorderPlaylist";
import type { CardVideo } from "../types/interfaces/Card";
import { getTrackIds } from "../utils/trackIds";
import { TrackList } from "./TrackList";
import classes from "./TrackList.module.css";
import { TrackRow, type TrackRowProps } from "./TrackRow";

const restrictToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
});

interface SortableTrackListProps {
  videos: CardVideo[];
  playlistId: number;
}

// TrackList of one of the user's playlists: its rows can be dragged.
export const SortableTrackList: FC<SortableTrackListProps> = memo(
  ({ videos: savedVideos, playlistId }) => {
    const { t } = useTranslation();
    const { videos, move } = useReorderPlaylist(playlistId, savedVideos);
    const ids = useMemo(() => getTrackIds(videos), [videos]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const activeIndex = activeId === null ? -1 : ids.indexOf(activeId);

    const sensors = useSensors(
      // The distance leaves plain clicks on the handle alone.
      useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
      useSensor(KeyboardSensor, {
        coordinateGetter: sortableKeyboardCoordinates,
      }),
    );

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
      setActiveId(null);
      if (!over) return;
      move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
    };

    const describe = (key: string, activeKey: unknown, overKey: unknown) =>
      t(`playlist.reorder.${key}`, {
        title: videos[ids.indexOf(String(activeKey))]?.title,
        position: ids.indexOf(String(overKey)) + 1,
        total: ids.length,
      });
    const announcements: Announcements = {
      onDragStart: ({ active }) => describe("start", active.id, active.id),
      onDragOver: ({ active, over }) =>
        over ? describe("over", active.id, over.id) : undefined,
      onDragEnd: ({ active, over }) =>
        over ? describe("end", active.id, over.id) : undefined,
      onDragCancel: ({ active }) => describe("cancel", active.id, active.id),
    };

    const getRowProps = (index: number): TrackRowProps => ({
      video: videos[index],
      index,
      queue: videos,
      playlistId,
    });

    return (
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        // Rows are mounted while scrolling, during a drag too.
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable: t("playlist.reorder.instructions"),
          },
        }}
        onDragStart={({ active }) => setActiveId(String(active.id))}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <TrackList
            videos={videos}
            renderRow={(index, id) => (
              <SortableRow
                {...getRowProps(index)}
                id={id}
                onMoveUp={index > 0 ? () => move(index, index - 1) : undefined}
                onMoveDown={
                  index < videos.length - 1
                    ? () => move(index, index + 1)
                    : undefined
                }
              />
            )}
          />
        </SortableContext>
        {createPortal(
          <DragOverlay>
            {activeIndex >= 0 ? (
              <TrackRow
                {...getRowProps(activeIndex)}
                dragged
                handle={
                  <span className={classes.grip}>
                    <IconGripVertical size={18} />
                  </span>
                }
              />
            ) : null}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>
    );
  },
);

const SortableRow: FC<TrackRowProps & { id: string }> = ({ id, ...props }) => {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      className={classes.sortable}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-dragging={isDragging || undefined}
    >
      <TrackRow
        {...props}
        handle={
          <UnstyledButton
            ref={setActivatorNodeRef}
            className={classes.grip}
            {...attributes}
            {...listeners}
            aria-label={t("playlist.reorder.handle", {
              title: props.video.title,
            })}
          >
            <IconGripVertical size={18} />
          </UnstyledButton>
        }
      />
    </div>
  );
};
