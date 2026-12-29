import { Button } from "@mantine/core";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { ExportData } from "./ExportData";
import { ImportData } from "./ImportData";
import { ModalSyncData } from "./ModalSyncData";
import { SaveData } from "./SaveData";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";

export const SettingsData = memo(() => {
  const { t } = useTranslation();

  return (
    <SettingsGroup title={t("settings.data.title")}>
      <SaveData />
      <ReceiveData />
      <ExportData />
      <ImportData />
    </SettingsGroup>
  );
});

// The other side of SaveData: types in the code given by another device.
const ReceiveData = memo(() => {
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.data.receive",
  });
  const [opened, setOpened] = useState(false);

  return (
    <>
      <SettingsRow
        title={t("title")}
        description={t("description")}
        stacked
        control={
          <Button variant="default" radius="xl" onClick={() => setOpened(true)}>
            {t("button")}
          </Button>
        }
      />
      <ModalSyncData opened={opened} onClose={() => setOpened(false)} />
    </>
  );
});
