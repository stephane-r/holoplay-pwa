import {
  Button,
  Checkbox,
  Flex,
  Select,
  Space,
  TextInput,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import type { Instance } from "../types/interfaces/Instance";
import { Form } from "./Form";
import { Modal } from "./Modal";

// The domain-name alternative deliberately has no TLD requirement (unlike a
// typical "URL validator" regex) — a self-hosted/internal instance is
// commonly reached by a bare hostname with no dot at all (a Docker service
// name like `invidious`, a LAN hostname, `localhost`), which a
// TLD-requiring pattern rejects outright (GH issue #95).
const URL_REGEX = new RegExp(
  "^(https?:\\/\\/)?" + // Protocol
    "(([a-z\\d]([a-z\\d-]*[a-z\\d])?)(\\.([a-z\\d]([a-z\\d-]*[a-z\\d])?))*|" + // Domain name or bare hostname
    "((\\d{1,3}\\.){3}\\d{1,3}))" + // Ip (v4) address
    "(\\:\\d+)?(\\/[-a-z\\d%_.~+]*)*" + // Port and path
    "(\\?[;&a-z\\d%_.~+=-]*)?" + // Query string
    "(\\#[-a-z\\d_]*)?$",
  "i",
);

interface ModalAddCustomInstanceProps {
  opened: boolean;
  onClose: () => void;
  stackId: string;
}

export const ModalAddCustomInstance: FC<ModalAddCustomInstanceProps> = memo(
  ({ opened, onClose, stackId }) => {
    const { t } = useTranslation("translation");
    const form = useForm({
      initialValues: {
        domain: "",
        type: "https",
        isDefault: false,
      },
      validate: {
        domain: (value) => !value.match(URL_REGEX),
      },
    });

    const handleSubmit = async (instance: {
      domain: string;
      type: string;
      isDefault: boolean;
    }) => {
      const customInstance = {
        domain: instance.domain,
        type: instance.type,
        uri: `${instance.type}://${instance.domain}`,
        custom: true,
      } as Instance;
      await database.updateSettingsWith((settings) => ({
        defaultInstance: instance.isDefault
          ? customInstance
          : settings.defaultInstance,
        currentInstance: customInstance,
        customInstances: [
          customInstance,
          ...(settings.customInstances ?? []).filter(
            ({ domain }) => domain !== customInstance.domain,
          ),
        ],
      }));

      notifications.show({
        title: t("modal.instance.add.notification.title"),
        message: `${instance.domain} ${t(
          "modal.instance.add.notification.message",
        )}`,
      });

      form.reset();
      onClose();
    };

    return (
      <Modal
        opened={opened}
        onClose={onClose}
        stackId={stackId}
        centered
        size="lg"
        title={t("modal.instance.add.title")}
      >
        <Form onSubmit={form.onSubmit((values) => handleSubmit(values))}>
          <TextInput
            data-autofocus
            placeholder={t("modal.instance.add.input.placeholder") as string}
            label={t("modal.instance.add.input.label")}
            description={t("modal.instance.add.input.description")}
            {...form.getInputProps("domain")}
          />
          <Space h="sm" />
          <Select
            label={t("modal.instance.add.type")}
            {...form.getInputProps("type")}
            data={[
              { label: "https", value: "https" },
              { label: "http", value: "http" },
            ]}
          />
          <Space h="lg" />
          <Checkbox
            label={t("modal.instance.add.default")}
            {...form.getInputProps("isDefault")}
          />
          <Flex gap={8} justify="flex-end" mt="xl">
            <Button onClick={onClose} color="gray">
              {t("modal.instance.add.button.cancel")}
            </Button>
            <Button type="submit" disabled={!form.isValid()}>
              {t("modal.instance.add.button.submit")}
            </Button>
          </Flex>
        </Form>
      </Modal>
    );
  },
);
