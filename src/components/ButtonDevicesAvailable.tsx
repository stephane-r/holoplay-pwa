import { Menu, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconDeviceDesktop } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerVideo } from "../providers/Player";
import { useRemoteDevices } from "../providers/Settings";
import { audioController } from "../services/playback/audioController";
import { sendToRemoteDevice } from "../services/remotePlay";
import type { RemoteDevice } from "../types/interfaces/Settings";
import { notifyError } from "../utils/notify";
import { DeviceIcon } from "./DeviceIcon";
import { PlayerIconButton } from "./PlayerIconButton";

interface ButtonDevicesAvailableProps {
  withCaption?: boolean;
}

export const ButtonDevicesAvailable: FC<ButtonDevicesAvailableProps> = memo(
  ({ withCaption = false }) => {
    const remoteDevices = useRemoteDevices();
    const { video } = usePlayerVideo();
    const { t } = useTranslation();

    if (!remoteDevices.length) {
      return null;
    }

    const handleRemotePlay = async (remoteDevice: RemoteDevice) => {
      if (!video) {
        return;
      }

      try {
        await sendToRemoteDevice({
          deviceUuid: remoteDevice.id,
          videoId: video.videoId,
        });
      } catch {
        notifyError({
          title: t("remote.device.send.notification.title"),
          message: t("remote.device.send.error"),
        });
        return;
      }

      notifications.show({
        title: t("remote.device.send.notification.title"),
        message: t("remote.device.send.notification.message"),
      });

      audioController.pause();
    };

    return (
      <Menu aria-label="Card menu" shadow="md" width={200}>
        <Menu.Target>
          <PlayerIconButton
            label={`${remoteDevices.length} ${t("remote.device.text", {
              count: remoteDevices.length,
            })}`}
            caption={withCaption ? t("player.devices") : undefined}
          >
            <IconDeviceDesktop size={20} />
          </PlayerIconButton>
        </Menu.Target>
        <Menu.Dropdown>
          {remoteDevices.map((device) => (
            <Menu.Item
              key={device.id}
              leftSection={<DeviceIcon type={device.type} size={16} />}
              onClick={() => handleRemotePlay(device)}
            >
              <Text size="sm" lineClamp={1}>
                {device.name}
              </Text>
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
    );
  },
);
