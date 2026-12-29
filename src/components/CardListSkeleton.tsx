import { Skeleton } from "@mantine/core";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { useGridColumns } from "../hooks/useGridColumns";
import cardClasses from "./Card.module.css";
import listClasses from "./CardList.module.css";
import classes from "./CardListSkeleton.module.css";

interface CardListSkeletonProps {
  horizontal?: boolean;
}

// Placeholder of a list of video cards, laid out like CardList.
export const CardListSkeleton: FC<CardListSkeletonProps> = memo(
  ({ horizontal = false }) => {
    const { t } = useTranslation();
    const columns = Math.max(useGridColumns(), 2);

    return (
      <div
        role="status"
        aria-label={t("loading")}
        className={
          horizontal
            ? `${listClasses.flexGrid} ${classes.row}`
            : listClasses.gridRow
        }
        style={
          horizontal
            ? undefined
            : { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }
        }
      >
        {Array.from({ length: horizontal ? 10 : columns * 3 }, (_, index) => (
          <div
            key={index}
            className={horizontal ? listClasses.flexColumn : undefined}
          >
            <div className={cardClasses.card}>
              <Skeleton radius={10} className={classes.cover} />
              <Skeleton height={14} mt={12} radius="sm" />
              <Skeleton height={12} mt={8} width="60%" radius="sm" />
            </div>
          </div>
        ))}
      </div>
    );
  },
);
