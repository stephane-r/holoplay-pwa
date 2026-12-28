import { ActionIcon, Button, Flex, TextInput, Tooltip } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconPlus } from "@tabler/icons-react";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { database } from "../services/database";
import { getPlaylistTitleErrorMessage } from "../utils/playlistTitleError";
import { Form } from "./Form";
import { Modal } from "./Modal";

export const ModalCreatePlaylist = memo(() => {
  const [opened, setOpened] = useState(false);
  const [playlistTitle, setPlaylistTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();

  // Reset on every open: the input is remounted empty, so a leftover title
  // from last time used to keep "Create" enabled and create it again.
  const open = () => {
    setPlaylistTitle("");
    setError(null);
    setOpened(true);
  };

  const handleAddToPlaylist = async () => {
    try {
      await database.createPlaylist(playlistTitle);
    } catch (caught) {
      const message = getPlaylistTitleErrorMessage(caught);
      if (!message) throw caught;
      setError(message);
      return;
    }

    notifications.show({
      title: t("modal.create.playlist.notification.title"),
      message: `${playlistTitle.trim()} ${t(
        "modal.create.playlist.notification.message",
      )}`,
    });

    setOpened(false);
  };

  return (
    <>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        centered
        size="lg"
        title={t("modal.create.playlist.title")}
      >
        <Form label="Form create playlist" onSubmit={handleAddToPlaylist}>
          <TextInput
            data-autofocus
            placeholder={t("modal.create.playlist.input.placeholder") as string}
            label={t("modal.create.playlist.input.placeholder")}
            value={playlistTitle}
            error={error}
            onChange={(event) => {
              setPlaylistTitle(event.target.value);
              setError(null);
            }}
          />
          <Flex gap={8} justify="flex-end" mt="xl">
            <Button onClick={() => setOpened(false)} color="gray">
              {t("button.cancel")}
            </Button>
            <Button type="submit" disabled={playlistTitle.trim().length === 0}>
              {t("modal.create.playlist.button.submit")}
            </Button>
          </Flex>
        </Form>
      </Modal>
      <Tooltip label={t("modal.create.playlist.title")} position="left">
        <ActionIcon
          aria-label="Open modal to create playlist"
          onClick={open}
          variant="filled"
          radius="xl"
          size="lg"
        >
          <IconPlus size={20} />
        </ActionIcon>
      </Tooltip>
    </>
  );
});
