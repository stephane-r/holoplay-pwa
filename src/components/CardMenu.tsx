import { ActionIcon, Menu } from "@mantine/core";
import {
  IconArrowDown,
  IconArrowUp,
  IconDots,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useIsLocalPlaylist } from "../hooks/useIsLocalPlaylist";
import { useRemoveFromPlaylist } from "../hooks/useRemoveFromPlaylist";
import type { CardVideo } from "../types/interfaces/Card";
import { ButtonFavorite } from "./ButtonFavorite";
import { ShareItems } from "./ButtonShare";
import { ModalAddToPlaylist } from "./ModalAddToPlaylist";
import { QueueMenuItems } from "./QueueMenuItems";

interface CardMenuProps {
  card: CardVideo;
  // Moves it within the playlist it is listed in.
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

export const CardMenu: FC<CardMenuProps> = memo(
  ({ card, onMoveUp, onMoveDown }) => {
    const [addToPlaylistModalOpened, setAddToPlaylistModalOpened] =
      useState(false);
    const { playlistId, isRemotePlaylistDetail, isLocalPlaylist } =
      useIsLocalPlaylist();
    const removeFromPlaylist = useRemoveFromPlaylist();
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
            <QueueMenuItems card={card} />
            <ButtonFavorite card={card} render="menu" iconSize={16} />
            {isRemotePlaylistDetail ? null : isLocalPlaylist ? (
              <Menu.Item
                onClick={() => removeFromPlaylist(Number(playlistId), card)}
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
            {onMoveUp ? (
              <Menu.Item
                onClick={onMoveUp}
                leftSection={<IconArrowUp size={16} />}
              >
                {t("menu.video.move.up")}
              </Menu.Item>
            ) : null}
            {onMoveDown ? (
              <Menu.Item
                onClick={onMoveDown}
                leftSection={<IconArrowDown size={16} />}
              >
                {t("menu.video.move.down")}
              </Menu.Item>
            ) : null}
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
      </>
    );
  },
);
