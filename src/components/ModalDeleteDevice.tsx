import { Button, Flex, Text } from "@mantine/core";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import type { RemoteDevice } from "../types/interfaces/Settings";
import { notifySuccess } from "../utils/notify";
import { Modal } from "./Modal";

interface ModalDeleteDeviceProps {
  opened: boolean;
  onClose: () => void;
  device: RemoteDevice;
}

export const ModalDeleteDevice: FC<ModalDeleteDeviceProps> = memo(
  ({ opened, onClose, device: remoteDevice }) => {
    const { t } = useTranslation();

    const handleDelete = async () => {
      await database.updateSettingsWith(({ devices }) => ({
        devices: (devices ?? []).filter(
          (device) => device.id !== remoteDevice.id,
        ),
      }));

      notifySuccess({
        message: t("modal.device.delete.notification.message"),
      });

      onClose();
    };

    return (
      <Modal
        opened={opened}
        onClose={onClose}
        centered
        size="lg"
        title={t("modal.device.delete.title")}
      >
        <Text>
          {t("modal.device.delete.title")}{" "}
          <strong>
            {remoteDevice.name} ({remoteDevice.id})
          </strong>{" "}
          ?
        </Text>
        <Flex gap={8} justify="flex-end" mt="xl">
          <Button onClick={onClose} color="gray">
            {t("button.cancel")}
          </Button>
          <Button onClick={handleDelete} color="red">
            {t("delete")}
          </Button>
        </Flex>
      </Modal>
    );
  },
);
