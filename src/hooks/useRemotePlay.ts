import { notifications } from "@mantine/notifications";
import { useEffect, useEffectEvent } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerVideo } from "../providers/Player";
import { useSettings } from "../providers/Settings";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import {
  isReceivingRemotePlay,
  listenToRemotePlay,
} from "../services/remotePlay";
import { usePlayVideo } from "./usePlayVideo";

export const useRemotePlay = () => {
  const { handlePlay } = usePlayVideo();
  const { video } = usePlayerVideo();
  const { loadingVideoId } = usePlaybackService();
  const { t } = useTranslation();
  const settings = useSettings();
  const isReceiving = isReceivingRemotePlay(settings);
  const { deviceId } = settings;

  const handleVideo = useEffectEvent((videoId: string) => {
    if (videoId === video?.videoId || videoId === loadingVideoId) return;

    handlePlay(videoId);
    notifications.show({
      title: t("remote.device.receive.notification.title"),
      message: t("remote.device.receive.notification.message"),
    });
  });

  useEffect(() => {
    if (!isReceiving || !deviceId) return;
    return listenToRemotePlay(deviceId, (videoId) => handleVideo(videoId));
  }, [isReceiving, deviceId]);

  return null;
};
