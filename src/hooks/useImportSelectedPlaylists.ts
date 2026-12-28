import { notifications } from "@mantine/notifications";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import { type LibraryPayload, pickFromLibrary } from "../utils/libraryPayload";
import { notifyError } from "../utils/notify";

// Importing the playlists/favorites picked from a validated export file —
// split out of ImportData.tsx's TransferListContainer so that component
// only renders the transfer-list UI. Merging with the existing library
// happens in database.importLibrary, in a single transaction.
export const useImportSelectedPlaylists = (
  library: LibraryPayload,
  onImported: () => void,
) => {
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.data.import",
  });

  const importSelected = async (titles: string[]) => {
    setLoading(true);

    try {
      await database.importLibrary(pickFromLibrary(library, titles));
      notifications.show({
        title: t("notification.title"),
        message: t("notification.message"),
      });
      onImported();
    } catch (error) {
      console.error(error);
      notifyError({
        title: t("notification.error.title"),
        message: t("notification.error.message"),
      });
    } finally {
      setLoading(false);
    }
  };

  return { loading, importSelected };
};
