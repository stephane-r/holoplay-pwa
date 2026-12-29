import {
  type Announcements,
  DndContext,
  type DragEndEvent,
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
import type { FC, PropsWithChildren, ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { DRAG_HANDLE_ATTRIBUTE } from "../hooks/useBottomSheet";
import classes from "./SortableList.module.css";

const restrictToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
});

interface SortableListProps {
  // One per item, in order.
  ids: string[];
  // Names an item, for screen readers.
  getTitle: (index: number) => string;
  onMove: (from: number, to: number) => void;
  // The id of the item being dragged, null once released.
  onActiveChange?: (id: string | null) => void;
}

// A vertical list whose <SortableItem>s are reordered with the mouse, a
// finger or the keyboard.
export const SortableList: FC<PropsWithChildren<SortableListProps>> = ({
  ids,
  getTitle,
  onMove,
  onActiveChange,
  children,
}) => {
  const { t } = useTranslation();

  const sensors = useSensors(
    // The distance leaves plain clicks on the handle alone.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    onActiveChange?.(null);
    if (!over || over.id === active.id) return;
    onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };

  const describe = (key: string, activeId: unknown, overId: unknown) =>
    t(`playlist.reorder.${key}`, {
      title: getTitle(ids.indexOf(String(activeId))),
      position: ids.indexOf(String(overId)) + 1,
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

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      // Virtualized rows are mounted while scrolling, during a drag too.
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: t("playlist.reorder.instructions"),
        },
      }}
      onDragStart={({ active }) => onActiveChange?.(String(active.id))}
      onDragEnd={handleDragEnd}
      onDragCancel={() => onActiveChange?.(null)}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
};

interface SortableItemProps {
  id: string;
  title: string;
  className?: string;
  children: (handle: ReactNode, isDragging: boolean) => ReactNode;
}

export const SortableItem: FC<SortableItemProps> = ({
  id,
  title,
  className = "",
  children,
}) => {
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
      className={`${classes.item} ${className}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-dragging={isDragging || undefined}
    >
      {children(
        <UnstyledButton
          ref={setActivatorNodeRef}
          className={classes.grip}
          {...attributes}
          {...listeners}
          {...{ [DRAG_HANDLE_ATTRIBUTE]: true }}
          aria-label={t("playlist.reorder.handle", { title })}
        >
          <IconGripVertical size={18} />
        </UnstyledButton>,
        isDragging,
      )}
    </div>
  );
};

// How the handle looks, on the copy of an item that follows the pointer.
export const DragGrip: FC = () => (
  <span className={classes.grip}>
    <IconGripVertical size={18} />
  </span>
);
