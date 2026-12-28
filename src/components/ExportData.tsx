import { Box, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { format } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { memo, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useSettings } from "../providers/Settings";
import { database } from "../services/database";
import { generateAndDownloadFile } from "../utils/generateAndDownloadFile";
import { FAVORITES_TITLE } from "../utils/libraryPayload";
import { ModalExportFilename } from "./ModalExportFilename";
import { TransferList } from "./TransferList";

export const ExportData = memo(() => {
  const [opened, setOpened] = useState(false);
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.data.export",
  });
  const [exportData, setExportData] = useState<string[]>([]);
  const playlists = useLiveQuery(() => database.getPlaylists(), []);
  const userData = useMemo(
    () => [FAVORITES_TITLE, ...(playlists ?? []).map((p) => p.title)],
    [playlists],
  );

  const handleDownloadFile = useCallback(
    async (fileName: string) => {
      setOpened(false);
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
    setOpened(true);
  }, []);

  return (
    <Box mt="lg">
      <BlockLastExport />
      <TransferList
        data={userData}
        handleSubmit={handleSubmit}
        buttonSubmitLabel={t("button.submit")}
        leftLabel={t("left")}
        rightLabel={t("right")}
      />
      <ModalExportFilename
        opened={opened}
        onClose={() => setOpened(false)}
        onSubmit={handleDownloadFile}
      />
    </Box>
  );
});

const BlockLastExport = memo(() => {
  const settings = useSettings();
  const { t } = useTranslation();

  if (settings.exportLastDate === "") {
    return null;
  }

  return (
    <Text mb="md">
      {t("settings.data.export.last.date")} :{" "}
      <strong>
        {format(new Date(settings.exportLastDate as string), "dd-MM-yyyy")}
      </strong>
    </Text>
  );
});
