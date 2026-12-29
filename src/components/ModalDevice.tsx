import { Button, Flex, Select, Space, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import type {
  RemoteDevice,
  RemoteDeviceType,
} from "../types/interfaces/Settings";
import { notifySuccess } from "../utils/notify";
import { Form } from "./Form";
import { Modal } from "./Modal";

interface ModalDeviceProps {
  opened: boolean;
  onClose: () => void;
  // The one to edit; adds a new one without it.
  device?: RemoteDevice;
}

interface FormData {
  id: string;
  name: string;
  type: RemoteDeviceType;
}

const INITIAL_VALUES = {
  id: "",
  name: "",
  type: "desktop",
} as FormData;

const REMOTE_DEVICES_ICONS_LABEL = ["desktop", "tablet", "mobile"];

export const ModalDevice: FC<ModalDeviceProps> = memo(
  ({ opened, onClose, device: editedDevice }) => {
    const { t } = useTranslation("translation");
    const form = useForm({
      initialValues: editedDevice
        ? {
            id: editedDevice.id,
            name: editedDevice.name,
            type: editedDevice.type,
          }
        : INITIAL_VALUES,
      validate: {
        id: (value) => !value.length,
        name: (value) => !value.length,
      },
    });
    const isNewDevice = !editedDevice;

    const handleSubmit = (formData: FormData) => {
      if (isNewDevice) {
        return handleAdd(formData);
      }
      return handleEdit(formData);
    };

    const handleEdit = async (formData: FormData) => {
      await database.updateSettingsWith(({ devices }) => ({
        devices: (devices ?? []).map((d) =>
          d.id === editedDevice?.id
            ? // Keep createdAt (the form doesn't carry it).
              ({
                ...d,
                ...formData,
                updatedAt: new Date().toISOString(),
              } as RemoteDevice)
            : d,
        ),
      }));

      notifySuccess({
        message: t("modal.device.edit.notification.message"),
      });

      onClose();
    };

    const handleAdd = async (formData: FormData) => {
      const device = {
        ...formData,
        createdAt: new Date().toISOString(),
      } as RemoteDevice;

      await database.updateSettingsWith(({ devices }) => ({
        devices: [
          device,
          // Adding a device again replaces it instead of duplicating it.
          ...(devices ?? []).filter((d) => d.id !== device.id),
        ],
      }));

      notifySuccess({
        message: t("modal.device.add.notification.message"),
      });

      form.reset();
      onClose();
    };

    return (
      <Modal
        opened={opened}
        onClose={onClose}
        centered
        size="lg"
        title={t(
          isNewDevice ? "modal.device.add.title" : "modal.device.edit.title",
        )}
      >
        <Form onSubmit={form.onSubmit((values) => handleSubmit(values))}>
          <TextInput
            data-autofocus
            placeholder={t("modal.device.add.input.id.placeholder")}
            label={t("modal.device.add.input.id.label")}
            description={t("modal.device.add.input.id.description")}
            {...form.getInputProps("id")}
          />
          <Space h="sm" />
          <TextInput
            data-autofocus
            placeholder={t("modal.device.add.input.name.placeholder")}
            label={t("modal.device.add.input.name.label")}
            {...form.getInputProps("name")}
          />
          <Space h="sm" />
          <Select
            label={t("modal.device.add.select.type.label")}
            data={REMOTE_DEVICES_ICONS_LABEL}
            {...form.getInputProps("type")}
          />
          <Flex gap={8} justify="flex-end" mt="xl">
            <Button onClick={onClose} color="gray">
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={!form.isValid()}>
              {t(isNewDevice ? "add" : "edit")}
            </Button>
          </Flex>
        </Form>
      </Modal>
    );
  },
);
