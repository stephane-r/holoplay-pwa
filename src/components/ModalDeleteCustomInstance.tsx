import { Button, Flex, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import type { Instance } from "../types/interfaces/Instance";
import { Modal } from "./Modal";

interface ModalDeleteCustomInstanceProps {
  opened: boolean;
  onClose: () => void;
  stackId: string;
  instance: Instance | null;
}

export const ModalDeleteCustomInstance: FC<ModalDeleteCustomInstanceProps> =
  memo(({ opened, onClose, stackId, instance }) => {
    const { t } = useTranslation("translation", {
      keyPrefix: "modal.instance.delete",
    });

    const handleDelete = async () => {
      if (!instance) return;

      await database.updateSettingsWith(({ customInstances }) => ({
        customInstances: (customInstances ?? []).filter(
          (customInstance) => customInstance.domain !== instance.domain,
        ),
      }));

      notifications.show({
        title: t("notification.title"),
        message: `${instance.domain} ${t("notification.message")}`,
      });

      onClose();
    };

    return (
      <Modal
        opened={opened}
        onClose={onClose}
        stackId={stackId}
        centered
        size="lg"
        title={t("title")}
      >
        <Text>
          {t("text")} <strong>{instance?.domain}</strong> ?
        </Text>
        <Flex gap={8} justify="flex-end" mt="xl">
          <Button onClick={onClose} color="gray">
            {t("button.cancel")}
          </Button>
          <Button onClick={handleDelete} color="red">
            {t("button.submit")}
          </Button>
        </Flex>
      </Modal>
    );
  });
