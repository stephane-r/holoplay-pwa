import { Menu } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconBrandYoutube,
  IconCopy,
  IconPlayerPlay,
  IconShare,
} from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerVideo } from "../providers/Player";
import { useSettings } from "../providers/Settings";
import { PlayerIconButton } from "./PlayerIconButton";

type ShareType = "holoplay" | "invidious" | "youtube";

interface ShareItemsProps {
  // Defaults to the video being played.
  videoId?: string;
}

export const ShareItems: FC<ShareItemsProps> = memo(({ videoId }) => {
  const { video } = usePlayerVideo();
  const sharedId = videoId ?? video?.videoId;
  const clipboard = useClipboard();
  const settings = useSettings();
  const { t } = useTranslation();

  const formateVideoUrl = (type: ShareType) => {
    switch (type) {
      case "holoplay":
        return `https://app.holoplay.io/?v=${sharedId}`;
      case "invidious":
        return `${settings.currentInstance?.uri}/watch?v=${sharedId}`;
      case "youtube":
        return `https://www.youtube.com/watch?v=${sharedId}`;
    }
  };

  const handleClick = (type: ShareType) => {
    clipboard.copy(formateVideoUrl(type));
    notifications.show({
      title: t("share.notification.title"),
      message: t("share.notification.message"),
    });
  };

  return (
    <>
      <Menu.Item
        onClick={() => handleClick("holoplay")}
        leftSection={<IconCopy size={18} />}
      >
        {t("share.holoplay.link")}
      </Menu.Item>
      <Menu.Item
        onClick={() => handleClick("invidious")}
        leftSection={<IconPlayerPlay size={18} />}
      >
        {t("share.invidious.link")}
      </Menu.Item>
      <Menu.Item
        onClick={() => handleClick("youtube")}
        leftSection={<IconBrandYoutube size={18} />}
      >
        {t("share.youtube.link")}
      </Menu.Item>
    </>
  );
});

export const ButtonShare = memo(() => {
  const { t } = useTranslation();

  return (
    <Menu shadow="md" width={220}>
      <Menu.Target>
        <PlayerIconButton
          label={t("button.share.video")}
          caption={t("menu.video.share")}
        >
          <IconShare size={20} />
        </PlayerIconButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t("share.title")}</Menu.Label>
        <ShareItems />
      </Menu.Dropdown>
    </Menu>
  );
});

export const ShareSubMenu = memo(() => {
  const { t } = useTranslation();

  return (
    <Menu.Sub position="left-end">
      <Menu.Sub.Target>
        <Menu.Sub.Item leftSection={<IconShare size={18} />}>
          {t("menu.video.share")}
        </Menu.Sub.Item>
      </Menu.Sub.Target>
      <Menu.Sub.Dropdown>
        <ShareItems />
      </Menu.Sub.Dropdown>
    </Menu.Sub>
  );
});
