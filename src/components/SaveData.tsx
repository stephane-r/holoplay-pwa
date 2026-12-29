import { Alert, Button, Text } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import { notifyError, notifySuccess } from "../utils/notify";
import { SettingsRow } from "./SettingsRow";

const saveData = async (): Promise<{ code: string }> => {
  const request = await fetch(`${process.env.REACT_APP_API_URL}/api/save`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ data: await database.exportLibrary() }),
  });
  if (!request.ok) {
    throw new Error(`Save request failed with status ${request.status}`);
  }
  return request.json();
};

export const SaveData = memo(() => {
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.data.save",
  });
  const { mutate, data, isPending } = useMutation({
    mutationFn: saveData,
    onSuccess: () => {
      notifySuccess({
        title: t("notification.title"),
        message: t("notification.message"),
      });
    },
    onError: () => {
      notifyError({
        title: t("notification.error.title"),
        message: t("notification.error.message"),
      });
    },
  });
  const code = data?.code;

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
          <Text>
            {t("backupcode")} : <strong>{code}</strong>. {t("backupcode2")}
          </Text>
        </Alert>
      ) : null}
    </SettingsRow>
  );
});
