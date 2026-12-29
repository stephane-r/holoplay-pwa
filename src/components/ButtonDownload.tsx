import { Menu } from "@mantine/core";
import { IconDownload } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerUrl, usePlayerVideo } from "../providers/Player";
import { PlayerIconButton } from "./PlayerIconButton";

const DownloadItems = memo(() => {
  const { video } = usePlayerVideo();
  const playerUrl = usePlayerUrl();

  const handleDownload = () => {
    window.open(playerUrl as string, "_blank");
  };

  return video?.adaptiveFormats.map((format) => (
    <Menu.Item key={format.type} onClick={handleDownload}>
      {format.type.replace(";", ",").replace('="', ": ").replace('"', "")}
    </Menu.Item>
  ));
});

export const ButtonDownload = memo(() => {
  const { video } = usePlayerVideo();
  const { t } = useTranslation();

  if (!video) return null;

  return (
    <Menu>
      <Menu.Target>
        <PlayerIconButton
          label={t("download.sound")}
          caption={t("menu.video.download")}
        >
          <IconDownload size={20} />
        </PlayerIconButton>
      </Menu.Target>
      <Menu.Dropdown mah={400} style={{ overflow: "auto" }}>
        <DownloadItems />
      </Menu.Dropdown>
    </Menu>
  );
});

export const DownloadSubMenu = memo(() => {
  const { t } = useTranslation();

  return (
    <Menu.Sub position="left-end">
      <Menu.Sub.Target>
        <Menu.Sub.Item leftSection={<IconDownload size={18} />}>
          {t("menu.video.download")}
        </Menu.Sub.Item>
      </Menu.Sub.Target>
      <Menu.Sub.Dropdown mah={400} style={{ overflow: "auto" }}>
        <DownloadItems />
      </Menu.Sub.Dropdown>
    </Menu.Sub>
  );
});
