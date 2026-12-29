import { ActionIcon, Menu } from "@mantine/core";
import { IconDots, IconPlus, IconTrash } from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useIsLocalPlaylist } from "../hooks/useIsLocalPlaylist";
import type { CardVideo } from "../types/interfaces/Card";
import { ButtonFavorite } from "./ButtonFavorite";
import { ShareItems } from "./ButtonShare";
import { ModalAddToPlaylist } from "./ModalAddToPlaylist";
import { ModalDeleteFromPlaylist } from "./ModalDeleteFromPlaylist";

interface CardMenuProps {
  card: CardVideo;
}

export const CardMenu: FC<CardMenuProps> = memo(({ card }) => {
  const [addToPlaylistModalOpened, setAddToPlaylistModalOpened] =
    useState(false);
  const [deleteFromPlaylistModalOpened, setDeleteFromPlaylistModalOpened] =
    useState(false);
  const { isRemotePlaylistDetail, isLocalPlaylist } = useIsLocalPlaylist();
  const { t } = useTranslation();

  return (
    <>
      <Menu shadow="md" width={240} position="bottom-end">
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            radius="xl"
            size={36}
            aria-label={t("menu.video.open")}
          >
            <IconDots size={18} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <ButtonFavorite card={card} render="menu" iconSize={16} />
          {isRemotePlaylistDetail ? null : isLocalPlaylist ? (
            <Menu.Item
              onClick={() => setDeleteFromPlaylistModalOpened(true)}
              color="red"
              leftSection={<IconTrash size={16} />}
            >
              {t("menu.video.remove.playlist")}
            </Menu.Item>
          ) : (
            <Menu.Item
              onClick={() => setAddToPlaylistModalOpened(true)}
              leftSection={<IconPlus size={16} />}
            >
              {t("menu.video.add.playlist")}
            </Menu.Item>
          )}
          <Menu.Divider />
          <Menu.Label>{t("menu.video.share")}</Menu.Label>
          <ShareItems videoId={card.videoId} />
        </Menu.Dropdown>
      </Menu>
      <ModalAddToPlaylist
        opened={addToPlaylistModalOpened}
        onClose={() => setAddToPlaylistModalOpened(false)}
        video={card}
      />
      <ModalDeleteFromPlaylist
        opened={deleteFromPlaylistModalOpened}
        onClose={() => setDeleteFromPlaylistModalOpened(false)}
        video={card}
      />
    </>
  );
});
