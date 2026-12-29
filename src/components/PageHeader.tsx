import { Group, Title } from "@mantine/core";
import type { FC, ReactNode } from "react";

import { ButtonHistoryBack } from "./ButtonHistoryBack";

interface PageHeaderProps {
  title: string;
  canGoBack?: boolean;
  // Actions, at the end of the row; below the title when they don't fit.
  children?: ReactNode;
}

export const PageHeader: FC<PageHeaderProps> = ({
  title,
  canGoBack = false,
  children,
}) => {
  return (
    <Group justify="space-between" gap="sm" mb="xl">
      <Group gap={20} wrap="nowrap">
        {canGoBack ? <ButtonHistoryBack /> : null}
        <Title order={1}>{title}</Title>
      </Group>
      {children ? <Group gap="xs">{children}</Group> : null}
    </Group>
  );
};
