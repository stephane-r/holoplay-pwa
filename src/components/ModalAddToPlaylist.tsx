import {
  Button,
  Divider,
  Flex,
  Select,
  Space,
  Text,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlaylists } from "../providers/Playlist";
import { database } from "../services/database";
import type { CardVideo } from "../types/interfaces/Card";
import { isLocalPlaylist } from "../utils/playlistIdentity";
import { getPlaylistTitleErrorMessage } from "../utils/playlistTitleError";
import { Form } from "./Form";
import { Modal } from "./Modal";

interface ModalAddToPlaylistProps {
  opened: boolean;
  onClose: () => void;
  video: CardVideo;
}

export const ModalAddToPlaylist: FC<ModalAddToPlaylistProps> = memo(
  ({ opened, onClose, video }) => {
    // Playlists are picked by ID: titles used to be the key, and with two
    // playlists sharing a title the video went to the first one.
    const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
      null,
    );
    const [newPlaylistTitle, setNewPlaylistTitle] = useState("");
    const [error, setError] = useState<string | null>(null);
    const playlists = usePlaylists();
    const localPlaylists = playlists.filter(isLocalPlaylist);
    const { t } = useTranslation();

    // Fresh form on every open.
    const [wasOpened, setWasOpened] = useState(opened);
    if (opened !== wasOpened) {
      setWasOpened(opened);
      if (opened) {
        setSelectedPlaylistId(null);
        setNewPlaylistTitle("");
        setError(null);
      }
    }

    const playlistsIsEmpty = localPlaylists.length === 0;

    const handleAddToPlaylist = async () => {
      if (selectedPlaylistId) {
        const added = await database.addVideoToPlaylist(
          Number(selectedPlaylistId),
          video,
        );
        notifications.show({
          title: video.title,
          message: t(
            added
              ? "modal.video.playlist.add"
              : "modal.video.playlist.add.already",
          ),
        });
      } else {
        try {
          await database.createPlaylist(newPlaylistTitle, [video]);
        } catch (caught) {
          const message = getPlaylistTitleErrorMessage(caught);
          if (!message) throw caught;
          setError(message);
          return;
        }
        notifications.show({
          title: video.title,
          message: t("modal.video.playlist.add"),
        });
      }

      onClose();
    };

    const disabled = !selectedPlaylistId && newPlaylistTitle.trim() === "";

    return (
      <>
        <Modal
          opened={opened}
          onClose={onClose}
          centered
          size="lg"
          title={t("modal.video.playlist.title")}
        >
          <Form label="Form add to playlist" onSubmit={handleAddToPlaylist}>
            {!playlistsIsEmpty ? (
              <>
                <Text>{t("modal.video.playlist.your.text")}</Text>
                <Space h={4} />
                <Select
                  label={t("modal.video.playlist.your.label")}
                  placeholder={
                    t("modal.video.playlist.your.placeholder") as string
                  }
                  data={localPlaylists.map((p) => ({
                    value: String(p.ID),
                    label: p.title,
                  }))}
                  value={selectedPlaylistId}
                  onChange={setSelectedPlaylistId}
                />
                {!selectedPlaylistId ? (
                  <>
                    <Space h={24} />
                    <Divider />
                    <Space h={16} />
                    <Text>{t("modal.video.playlist.or")}</Text>
                  </>
                ) : null}
              </>
            ) : null}
            {!selectedPlaylistId ? (
              <>
                {playlistsIsEmpty ? (
                  <Text>{t("modal.video.playlist.selected.text")}</Text>
                ) : null}
                <Space h={4} />
                <TextInput
                  data-autofocus
                  placeholder={
                    t("modal.video.playlist.selected.placeholder") as string
                  }
                  label={t("modal.video.playlist.selected.label")}
                  value={newPlaylistTitle}
                  error={error}
                  onChange={(event) => {
                    setNewPlaylistTitle(event.target.value);
                    setError(null);
                  }}
                />
              </>
            ) : null}
            <Flex gap={8} justify="flex-end" mt="xl">
              <Button onClick={onClose} color="gray">
                {t("button.cancel")}
              </Button>
              <Button type="submit" disabled={disabled}>
                {t("modal.video.playlist.button.add")}
              </Button>
            </Flex>
          </Form>
        </Modal>
      </>
    );
  },
);
