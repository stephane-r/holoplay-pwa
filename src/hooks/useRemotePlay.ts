import { notifications } from "@mantine/notifications";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerVideo } from "../providers/Player";
import { database } from "../services/database";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import {
  type PingRemotePlayResponse,
  clearRemoteDevice,
  pingRemotePlay,
} from "../services/remotePlay";
import { usePlayVideo } from "./usePlayVideo";

export const useRemotePlay = () => {
  const { handlePlay } = usePlayVideo();
  const { video } = usePlayerVideo();
  const { loadingVideoId } = usePlaybackService();
  const { t } = useTranslation();

  const { data, dataUpdatedAt } = useQuery({
    queryKey: ["remote-request"],
    queryFn: pingRemotePlay,
    refetchInterval: 1000,
  });

  const handleRequest = useEffectEvent(
    async (request: PingRemotePlayResponse) => {
      if (request.videoId === video?.videoId) return;
      if (request.videoId === loadingVideoId) return;

      handlePlay(request.videoId);
      const settings = await database.getSettings();
      if (settings) {
        clearRemoteDevice(settings.deviceId);
      }
      notifications.show({
        title: t("remote.device.receive.notification.title"),
        message: t("remote.device.receive.notification.message"),
      });
    },
  );

  // Keyed on dataUpdatedAt, not data: structural sharing keeps the same
  // `data` reference when a poll returns an identical request.
  useEffect(() => {
    if (data) handleRequest(data);
  }, [data, dataUpdatedAt]);

  return null;
};
