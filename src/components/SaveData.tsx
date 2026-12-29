import { Alert, Button, Group, Text } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { useMutation } from "@tanstack/react-query";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import { SyncError, sendLibrary } from "../services/librarySync";
import { notifyError, notifySuccess } from "../utils/notify";
import { formatSyncCode } from "../utils/syncCode";
import { SettingsRow } from "./SettingsRow";

export const SaveData = memo(() => {
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.data.save",
  });
  const { t: tRoot } = useTranslation();
  const clipboard = useClipboard();
  const { mutate, data, isPending } = useMutation({
    mutationFn: async () => sendLibrary(await database.exportLibrary()),
    onSuccess: () => {
      notifySuccess({
        title: t("notification.title"),
        message: t("notification.message"),
      });
    },
    onError: (error) => {
      notifyError({
        title: t("notification.error.title"),
        message:
          error instanceof SyncError && error.reason === "unsupported"
            ? tRoot("sync.error.unsupported")
            : t("notification.error.message"),
      });
    },
  });
  const code = data ? formatSyncCode(data) : null;

  return (
    <SettingsRow
      title={t("title")}
      description={t("description")}
      stacked
      control={
        <Button
          variant="default"
          radius="xl"
          loading={isPending}
          onClick={() => mutate()}
        >
          {t("button.save")}
        </Button>
      }
    >
      {code ? (
        <Alert mt="sm" title="Code">
          <Group justify="space-between" gap="sm">
            <Text>
              {t("backupcode")} : <strong>{code}</strong>. {t("backupcode2")}
            </Text>
            <Button
              variant="default"
              radius="xl"
              size="xs"
              onClick={() => clipboard.copy(code)}
            >
              {tRoot(
                clipboard.copied
                  ? "settings.devices.copied"
                  : "settings.devices.copy",
              )}
            </Button>
          </Group>
        </Alert>
      ) : null}
    </SettingsRow>
  );
});
