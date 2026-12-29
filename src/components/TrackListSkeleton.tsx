import { Skeleton } from "@mantine/core";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import listClasses from "./TrackList.module.css";
import classes from "./TrackRow.module.css";

const ROWS = 8;

export const TrackListSkeleton = memo(() => {
  const { t } = useTranslation();

  return (
    <div role="status" aria-label={t("loading")}>
      {Array.from({ length: ROWS }, (_, index) => (
        <div key={index} className={listClasses.item}>
          <div className={classes.row} style={{ pointerEvents: "none" }}>
            <Skeleton className={classes.thumbnail} />
            <Skeleton height={14} width="45%" radius="sm" />
          </div>
        </div>
      ))}
    </div>
  );
});
