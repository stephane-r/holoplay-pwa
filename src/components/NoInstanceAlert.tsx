import { Alert, Button, Text } from "@mantine/core";
import { IconServerOff } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { useNoInstance } from "../providers/Settings";

// Shown above every page while no Invidious instance is available: without
// one nothing can be searched or played, and each page used to show its own
// raw error ("No current instance") without saying what to do about it.
export const NoInstanceAlert = memo(() => {
  const noInstance = useNoInstance();
  const { pathname } = useLocation();
  const { t } = useTranslation();

  if (!noInstance) {
    return null;
  }

  const onSettings = pathname === "/settings";

  return (
    <Alert
      color="orange"
      icon={<IconServerOff />}
      title={t("instance.none.title")}
      mb="xl"
    >
      <Text size="sm">
        {t(onSettings ? "instance.none.settings" : "instance.none.message")}
      </Text>
      {onSettings ? null : (
        <Button component={Link} to="/settings" mt="md" size="xs">
          {t("instance.none.button")}
        </Button>
      )}
    </Alert>
  );
});
