import { type FileRejection } from "@mantine/dropzone";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  type LibraryPayload,
  parseLibraryPayload,
} from "../utils/libraryPayload";
import { notifyError } from "../utils/notify";

// Parsing the dropped export file and holding its validated contents until
// the user picks which playlists to import — split out of ImportData.tsx so
// that component only renders the dropzone/transfer-list UI.
export const useImportPlaylistsFile = () => {
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.data.import",
  });
  const [library, setLibrary] = useState<LibraryPayload | null>(null);

  const notifyInvalidFile = () =>
    notifyError({
      title: t("notification.error.title"),
      message: t("notification.error.invalid"),
    });

  const handleDrop = (files: File[]) => {
    const file = files[0];
    const reader = new FileReader();

    reader.addEventListener("load", (event) => {
      try {
        // Validated up front: an unexpected shape (e.g. `{}`) used to reach
        // the transfer list as-is and crash the settings page.
        setLibrary(
          parseLibraryPayload(JSON.parse(event.target?.result as string)),
        );
      } catch {
        notifyInvalidFile();
      }
    });
    reader.addEventListener("error", notifyInvalidFile);
    reader.readAsText(file);
  };

  const handleReject = ([file]: FileRejection[]) => {
    const [error] = file.errors;
    notifyError({
      title: t("notification.error.title"),
      message: error.message,
    });
  };

  const clear = () => setLibrary(null);

  return { library, handleDrop, handleReject, clear };
};
