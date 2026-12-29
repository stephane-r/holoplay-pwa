import { Button, Text } from "@mantine/core";
import { IconCloudOff, IconRefresh } from "@tabler/icons-react";
import type { FC } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { EmptyState } from "./EmptyState";

interface ErrorStateProps {
  onRetry: () => void;
  // The technical message, for whoever wants to report it.
  detail?: string;
  // For a section of a page rather than its main content.
  compact?: boolean;
}

// Something couldn't be loaded, most often because of the instance.
export const ErrorState: FC<ErrorStateProps> = ({
  onRetry,
  detail,
  compact,
}) => {
  const { t } = useTranslation();

  return (
    <div role="alert">
      <EmptyState
        icon={IconCloudOff}
        title={t("error.load.title")}
        message={
          <>
            {t("error.load.message")}
            {detail ? (
              <Text span display="block" size="xs" mt={6}>
                {detail}
              </Text>
            ) : null}
          </>
        }
        compact={compact}
        action={
          <>
            <Button
              radius="xl"
              leftSection={<IconRefresh size={16} />}
              onClick={onRetry}
            >
              {t("error.load.retry")}
            </Button>
            <Button
              component={Link}
              to="/settings"
              radius="xl"
              variant="default"
            >
              {t("page.settings.title")}
            </Button>
          </>
        }
      />
    </div>
  );
};
