import { useMutation } from "@tanstack/react-query";
import { type ChangeEvent, useState } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import { SyncError, receiveLibrary } from "../services/librarySync";
import { notifyError, notifySuccess } from "../utils/notify";
import {
  SYNC_CODE_LENGTH,
  formatSyncCode,
  normalizeSyncCode,
} from "../utils/syncCode";

// Looking up a sync code and importing the playlists/favorites it
// resolves to — split out of ModalSyncData.tsx so that component only
// renders the form.
export const useSyncData = (onClose: () => void) => {
  const [code, setCode] = useState("");
  const { t } = useTranslation();

  // A mutation, not a query: each submission is its own lookup + import,
  // and the modal is mounted twice (desktop navbar and mobile header) without
  // the two sharing any cache entry.
  const { mutate, isPending } = useMutation({
    mutationFn: async (value: string) => {
      await database.importLibrary(await receiveLibrary(value));
    },
    onSuccess: () => {
      notifySuccess({
        title: t("modal.sync.notification.success.title"),
        message: t("modal.sync.notification.success.message"),
      });
      setCode("");
      onClose();
    },
    onError: (error) => {
      const reason = error instanceof SyncError ? error.reason : "invalid-code";
      notifyError({
        title: t("modal.sync.notification.error.title"),
        message: t(
          reason === "invalid-code"
            ? "modal.sync.notification.error.message"
            : `sync.error.${reason}`,
        ),
      });
    },
  });

  const handleChange = ({
    currentTarget: { value, selectionStart },
  }: ChangeEvent<HTMLInputElement>) => {
    // Only grouped when typing at the end: rewriting the value sends the
    // cursor there, which gets in the way of fixing a character.
    setCode(selectionStart === value.length ? formatSyncCode(value) : value);
  };

  return {
    code,
    isComplete: normalizeSyncCode(code).length === SYNC_CODE_LENGTH,
    isLoading: isPending,
    handleChange,
    handleSubmit: () => mutate(code),
  };
};
