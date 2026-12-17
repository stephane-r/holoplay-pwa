import { Button, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { memo, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { useServiceWorker } from "../hooks/useServiceWorker";

const NOTIFICATION_ID = "app-update";

export const AppUpdate = memo(() => {
  const { showReload, reloadPage } = useServiceWorker();
  const { t } = useTranslation();

  useEffect(() => {
    if (showReload) {
      // An explicit button instead of `onClick` on the whole notification:
      // the close (×) button sits inside it and doesn't stop propagation,
      // so dismissing the notification used to trigger the update too —
      // and a clickable <div> isn't reachable from the keyboard.
      notifications.show({
        id: NOTIFICATION_ID,
        title: t("app.update.title"),
        message: (
          <>
            <Text size="sm">{t("app.update.message")}</Text>
            <Button
              size="xs"
              mt="xs"
              onClick={() => {
                notifications.hide(NOTIFICATION_ID);
                reloadPage();
              }}
            >
              {t("app.update.button")}
            </Button>
          </>
        ),
        autoClose: false,
      });
    }
  }, [reloadPage, showReload, t]);

  return null;
});
