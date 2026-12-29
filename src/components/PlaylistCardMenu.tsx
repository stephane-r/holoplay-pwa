import { ActionIcon, Menu } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconDots,
  IconEdit,
  IconPlaylistAdd,
  IconPlaylistX,
  IconTrash,
} from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlaylists } from "../providers/Playlist";
import { database } from "../services/database";
import type { CardPlaylist } from "../types/interfaces/Card";
import { isLocalPlaylist } from "../utils/playlistIdentity";
import { ButtonFavorite } from "./ButtonFavorite";
import { ModalDeletePlaylist } from "./ModalDeletePlaylist";
import { ModalUpdatePlaylist } from "./ModalUpdatePlaylist";

interface PlaylistCardMenuProps {
  playlist: CardPlaylist;
  // Off where the favorite button is already shown beside the menu.
  withFavorite?: boolean;
  // "default" has a border, to go with other buttons.
  variant?: "subtle" | "default";
  onDeleted?: () => void;
}

export const PlaylistCardMenu: FC<PlaylistCardMenuProps> = memo(
  ({ playlist, withFavorite = true, variant = "subtle", onDeleted }) => {
    const [modalUpdateOpened, setModalUpdateOpened] = useState(false);
    const [modalDeleteOpened, setModalDeleteOpened] = useState(false);
    const { t } = useTranslation();
    const isLocal = isLocalPlaylist(playlist);

    return (
      <>
        <Menu shadow="md" width={240} position="bottom-end">
          <Menu.Target>
            <ActionIcon
              variant={variant}
              color="gray"
              radius="xl"
              size={36}
              aria-label={t("menu.video.open")}
            >
              <IconDots size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {withFavorite ? (
              <ButtonFavorite card={playlist} render="menu" iconSize={16} />
            ) : null}
            {isLocal ? (
              <>
                <Menu.Item
                  leftSection={<IconEdit size={16} />}
                  onClick={() => setModalUpdateOpened(true)}
                >
                  {t("playlist.nemu.edit")}
                </Menu.Item>
                <Menu.Item
                  color="red"
                  leftSection={<IconTrash size={16} />}
                  onClick={() => setModalDeleteOpened(true)}
                >
                  {t("playlist.nemu.delete")}
                </Menu.Item>
              </>
            ) : (
              <SaveItem playlist={playlist} />
            )}
          </Menu.Dropdown>
        </Menu>
        {isLocal ? (
          <>
            <ModalUpdatePlaylist
              opened={modalUpdateOpened}
              onClose={() => setModalUpdateOpened(false)}
              playlist={playlist}
            />
            <ModalDeletePlaylist
              opened={modalDeleteOpened}
              onClose={() => setModalDeleteOpened(false)}
              onDeleted={onDeleted}
              playlist={playlist}
            />
          </>
        ) : null}
      </>
    );
  },
);

// Adds a playlist from YouTube to the user's own, or removes it.
const SaveItem: FC<{ playlist: CardPlaylist }> = memo(({ playlist }) => {
  const { t } = useTranslation();
  const isSaved = usePlaylists().some(
    ({ playlistId }) => playlistId === playlist.playlistId,
  );

  const handleClick = async () => {
    if (isSaved) {
      await database.deleteRemotePlaylist(playlist.playlistId as string);
    } else {
      await database.saveRemotePlaylist(playlist);
    }
    const action = isSaved ? "delete" : "save";
    notifications.show({
      title: t(`playlist.card.${action}.notification.title`),
      message: t(`playlist.card.${action}.notification.message`, {
        title: playlist.title,
      }),
    });
  };

  return (
    <Menu.Item
      onClick={handleClick}
      leftSection={
        isSaved ? <IconPlaylistX size={16} /> : <IconPlaylistAdd size={16} />
      }
    >
      {t(isSaved ? "playlist.card.button.delete" : "playlist.card.button.save")}
    </Menu.Item>
  );
});
