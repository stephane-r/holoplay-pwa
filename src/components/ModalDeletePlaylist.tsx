import { Box, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import type { CardPlaylist } from "../types/interfaces/Card";
import { Modal } from "./Modal";
import { ModalActions } from "./ModalActions";

interface ModalDeletePlaylistProps {
  opened: boolean;
  onClose: () => void;
  onDeleted?: () => void;
  playlist: CardPlaylist;
}

export const ModalDeletePlaylist: FC<ModalDeletePlaylistProps> = memo(
  ({ opened, onClose, onDeleted, playlist }) => {
    const { t } = useTranslation();

    const handleDeletePlaylist = async () => {
      await database.deletePlaylist(playlist.ID as number);
      notifications.show({
        title: t("modal.playlist.delete.notification.title"),
        message: `${playlist.title} ${t(
          "modal.playlist.delete.notification.message",
        )}`,
      });

      onClose();
      onDeleted?.();
    };

    return (
      <Modal
        opened={opened}
        onClose={() => onClose()}
        centered
        size="md"
        title={t("modal.playlist.delete.title")}
      >
        <Box role="form" aria-label={t("modal.playlist.delete.button.submit")}>
          <Text>
            {t("modal.playlist.delete.text", { title: playlist.title })}
          </Text>
          <ModalActions
            danger
            onCancel={onClose}
            submitLabel={t("modal.playlist.delete.button.submit")}
            onSubmit={handleDeletePlaylist}
          />
        </Box>
      </Modal>
    );
  },
);
