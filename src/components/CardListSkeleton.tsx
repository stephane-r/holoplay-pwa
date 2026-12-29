import { Skeleton } from "@mantine/core";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { useGridColumns } from "../hooks/useGridColumns";
import cardClasses from "./Card.module.css";
import listClasses from "./CardList.module.css";
import classes from "./CardListSkeleton.module.css";

interface CardListSkeletonProps {
  horizontal?: boolean;
  // Of a grid; e.g. a single one while loading more.
  rows?: number;
}

// Placeholder of a list of video cards, laid out like CardList.
export const CardListSkeleton: FC<CardListSkeletonProps> = memo(
  ({ horizontal = false, rows = 3 }) => {
    const { t } = useTranslation();
    const columns = useGridColumns();

    return (
      <div
        role="status"
        aria-label={t("loading")}
        className={
          horizontal
            ? `${listClasses.flexGrid} ${classes.row}`
            : `${listClasses.gridRow} ${classes.grid}`
        }
        style={
          horizontal
            ? undefined
            : { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }
        }
      >
        {Array.from(
          { length: horizontal ? 10 : columns * rows },
          (_, index) => (
            <div
              key={index}
              className={horizontal ? listClasses.flexColumn : undefined}
            >
              <div className={`${cardClasses.card} ${classes.card}`}>
                <Skeleton radius={10} className={classes.cover} />
                <Skeleton height={14} mt={12} radius="sm" />
                <Skeleton height={12} mt={8} width="60%" radius="sm" />
              </div>
            </div>
          ),
        )}
      </div>
    );
  },
);
