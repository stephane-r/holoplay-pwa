import { Button, Text, Title } from "@mantine/core";
import type { ComponentType, FC, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import classes from "./EmptyState.module.css";

interface EmptyStateProps {
  icon: ComponentType<{ size?: number; stroke?: number }>;
  title: string;
  message?: string;
  // What to do about it, e.g. <ButtonExploreGenres />.
  action?: ReactNode;
  testId?: string;
}

// A page or list with nothing in it yet. Errors stay in a red Alert.
export const EmptyState: FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  message,
  action,
  testId,
}) => (
  <div className={classes.container} data-testid={testId}>
    <span className={classes.icon}>
      <Icon size={32} stroke={1.5} />
    </span>
    <Title order={2} size="h3">
      {title}
    </Title>
    {message ? (
      <Text c="dimmed" maw={420}>
        {message}
      </Text>
    ) : null}
    {action ? <div className={classes.action}>{action}</div> : null}
  </div>
);

export const ButtonExploreGenres = () => {
  const { t } = useTranslation();

  return (
    <Button component={Link} to="/genres" radius="xl">
      {t("button.explore.genres")}
    </Button>
  );
};
