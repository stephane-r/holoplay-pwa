import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useLiveQuery } from "dexie-react-hooks";
import { memo, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useSettings } from "../providers/Settings";
import { database } from "../services/database";
import { generateAndDownloadFile } from "../utils/generateAndDownloadFile";
import { FAVORITES_TITLE } from "../utils/libraryPayload";
import { Modal } from "./Modal";
import { ModalExportFilename } from "./ModalExportFilename";
import { SettingsRow } from "./SettingsRow";
import { TransferList } from "./TransferList";

export const ExportData = memo(() => {
  // One after the other: what to export, then the file name.
  const [step, setStep] = useState<"selection" | "filename" | null>(null);
  const { t, i18n } = useTranslation("translation", {
    keyPrefix: "settings.data.export",
  });
  const { exportLastDate } = useSettings();
  const [exportData, setExportData] = useState<string[]>([]);
  const playlists = useLiveQuery(() => database.getPlaylists(), []);
  const userData = useMemo(
    () => [FAVORITES_TITLE, ...(playlists ?? []).map((p) => p.title)],
    [playlists],
  );

  const handleDownloadFile = useCallback(
    async (fileName: string) => {
      setStep(null);
      const playlists = await database.exportLibrary(exportData);
      generateAndDownloadFile({ playlists }, fileName);
      notifications.show({
        title: t("notification.title"),
        message: t("notification.message"),
      });
    },
    [exportData, t],
  );

  const handleSubmit = useCallback((importData: string[]) => {
    setExportData(importData);
    setStep("filename");
  }, []);

  return (
    <>
      <SettingsRow
        title={t("title")}
        description={
          exportLastDate
            ? `${t("last.date")} : ${new Intl.DateTimeFormat(i18n.language, {
                dateStyle: "long",
              }).format(new Date(exportLastDate))}`
            : t("description")
        }
        control={
          <Button
            variant="default"
            radius="xl"
            onClick={() => setStep("selection")}
          >
            {t("button")}
          </Button>
        }
      />
      <Modal
        opened={step === "selection"}
        onClose={() => setStep(null)}
        centered
        size="xl"
        title={t("title")}
      >
        <TransferList
          data={userData}
          handleSubmit={handleSubmit}
          buttonSubmitLabel={t("button.submit")}
          leftLabel={t("left")}
          rightLabel={t("right")}
        />
      </Modal>
      <ModalExportFilename
        opened={step === "filename"}
        onClose={() => setStep(null)}
        onSubmit={handleDownloadFile}
      />
    </>
  );
});
