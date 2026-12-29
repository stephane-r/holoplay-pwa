import { Skeleton, Text, Title } from "@mantine/core";
import type { FC, ReactNode } from "react";

import { ButtonHistoryBack } from "./ButtonHistoryBack";
import classes from "./DetailHeader.module.css";

interface DetailHeaderProps {
  title: string;
  artwork: ReactNode;
  // Round, for a channel's avatar.
  roundArtwork?: boolean;
  titleBadge?: ReactNode;
  // Shown on one line, separated by dots; empty ones are left out.
  details?: (string | null | undefined)[];
  description?: string;
  actions?: ReactNode;
}

// Top of the playlist and channel pages.
export const DetailHeader: FC<DetailHeaderProps> = ({
  title,
  artwork,
  roundArtwork = false,
  titleBadge,
  details = [],
  description,
  actions,
}) => (
  <header className={classes.wrapper}>
    <ButtonHistoryBack />
    <div className={classes.header}>
      <div className={classes.artwork} data-round={roundArtwork || undefined}>
        {artwork}
      </div>
      <div className={classes.text}>
        <div className={classes.titleRow}>
          <Title order={1} className={classes.title}>
            {title}
          </Title>
          {titleBadge}
        </div>
        <Text c="dimmed" size="sm">
          {details.filter(Boolean).join(" · ")}
        </Text>
        {description ? (
          <Text c="dimmed" size="sm" lineClamp={2} maw={720}>
            {description}
          </Text>
        ) : null}
      </div>
      <div className={classes.actions}>{actions}</div>
    </div>
  </header>
);

// Same size as the header, while its content loads.
export const DetailHeaderSkeleton: FC = () => (
  <header className={classes.wrapper}>
    <ButtonHistoryBack />
    <div className={classes.header} aria-hidden>
      <div className={classes.artwork}>
        <Skeleton height="100%" radius={0} />
      </div>
      <div className={classes.text}>
        <Skeleton height={28} width="60%" radius="sm" />
        <Skeleton height={14} width="35%" radius="sm" />
      </div>
      <div className={classes.actions}>
        <Skeleton height={36} width={120} radius="xl" />
        <Skeleton height={36} width={120} radius="xl" />
      </div>
    </div>
  </header>
);
