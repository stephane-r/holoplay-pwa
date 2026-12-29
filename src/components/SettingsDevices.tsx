import { ActionIcon, Button, Group, Menu, Switch } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { IconDots, IconEdit, IconTrash } from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useSettings } from "../providers/Settings";
import { database } from "../services/database";
import { isReceivingRemotePlay } from "../services/remotePlay";
import type { RemoteDevice } from "../types/interfaces/Settings";
import { DeviceIcon } from "./DeviceIcon";
import { ModalDeleteDevice } from "./ModalDeleteDevice";
import { ModalDevice } from "./ModalDevice";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";

export const SettingsDevices = memo(() => {
  const { devices } = useSettings();
  const { t } = useTranslation();

  return (
    <SettingsGroup title={t("settings.devices.title")}>
      <ReceiveRemotePlay />
      <CurrentDevice />
      {(devices ?? []).map((device) => (
        <DeviceRow key={device.id} device={device} />
      ))}
      <AddDevice />
    </SettingsGroup>
  );
});

const ReceiveRemotePlay = memo(() => {
  const isReceiving = isReceivingRemotePlay(useSettings());
  const { t } = useTranslation();

  return (
    <SettingsRow
      title={t("settings.devices.receive.title")}
      description={t("settings.devices.receive.description")}
      control={
        <Switch
          size="md"
          checked={isReceiving}
          aria-label={t("settings.devices.receive.title")}
          onChange={() =>
            database.updateSettings({ receiveRemotePlay: !isReceiving })
          }
        />
      }
    />
  );
});

const CurrentDevice = memo(() => {
  const { deviceId } = useSettings();
  const { t } = useTranslation();
  const clipboard = useClipboard();

  return (
    <SettingsRow
      title={t("settings.devices.current")}
      description={deviceId}
      control={
        <Button
          variant="default"
          radius="xl"
          onClick={() => {
            clipboard.copy(deviceId);
            // Copied to be entered on another device, to play from there.
            database.updateSettings({ receiveRemotePlay: true });
          }}
        >
          {t(
            clipboard.copied
              ? "settings.devices.copied"
              : "settings.devices.copy",
          )}
        </Button>
      }
    />
  );
});

const DeviceRow: FC<{ device: RemoteDevice }> = memo(({ device }) => {
  const { t } = useTranslation();
  const [opened, setOpened] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpened(null);

  return (
    <>
      <SettingsRow
        title={
          <Group component="span" gap={8} wrap="nowrap">
            <DeviceIcon type={device.type} size={18} />
            {device.name}
          </Group>
        }
        description={device.id}
        control={
          <Menu shadow="md" width={200} position="bottom-end">
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                color="gray"
                radius="xl"
                size={36}
                aria-label={`${t("menu.video.open")} ${device.name}`}
              >
                <IconDots size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<IconEdit size={16} />}
                onClick={() => setOpened("edit")}
              >
                {t("edit")}
              </Menu.Item>
              <Menu.Item
                color="red"
                leftSection={<IconTrash size={16} />}
                onClick={() => setOpened("delete")}
              >
                {t("delete")}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        }
      />
      <ModalDevice opened={opened === "edit"} onClose={close} device={device} />
      <ModalDeleteDevice
        opened={opened === "delete"}
        onClose={close}
        device={device}
      />
    </>
  );
});

const AddDevice = memo(() => {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);

  return (
    <>
      <SettingsRow
        title={t("devices.button.add")}
        description={t("settings.devices.add.description")}
        control={
          <Button variant="default" radius="xl" onClick={() => setOpened(true)}>
            {t("add")}
          </Button>
        }
      />
      <ModalDevice opened={opened} onClose={() => setOpened(false)} />
    </>
  );
});
