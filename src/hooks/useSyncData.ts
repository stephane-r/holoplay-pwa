import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import useDigitInput from "react-digit-input";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import {
  type LibraryPayload,
  parseLibraryPayload,
} from "../utils/libraryPayload";
import { notifyError, notifySuccess } from "../utils/notify";

const syncData = async (code: string): Promise<LibraryPayload> => {
  const request = await fetch(
    `${process.env.REACT_APP_API_URL}/api/sync/${code}`,
  );
  if (!request.ok) {
    throw new Error(`Sync request failed with status ${request.status}`);
  }
  const { data } = await request.json();
  return parseLibraryPayload(data);
};

// Looking up a backup code and importing the playlists/favorites it
// resolves to — split out of ModalSyncData.tsx so that component only
// renders the digit-input form.
export const useSyncData = (onClose: () => void) => {
  const [value, onChange] = useState("");
  const { t } = useTranslation();
  const digits = useDigitInput({
    acceptedCharacters: /^[0-9]$/,
    length: 6,
    value,
    onChange,
  });

  // A mutation, not a query: each submission is its own lookup + import,
  // and the modal is mounted twice (desktop navbar and mobile header) without
  // the two sharing any cache entry.
  const { mutate, isPending } = useMutation({
    mutationFn: async (code: string) => {
      await database.importLibrary(await syncData(code));
    },
    onSuccess: () => {
      notifySuccess({
        title: t("modal.sync.notification.success.title"),
        message: t("modal.sync.notification.success.message"),
      });
      onClose();
    },
    onError: () => {
      notifyError({
        title: t("modal.sync.notification.error.title"),
        message: t("modal.sync.notification.error.message"),
      });
    },
  });

  const handleSubmit = () => {
    mutate(value);
  };

  return { digits, isLoading: isPending, handleSubmit };
};
