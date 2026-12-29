import { Button, Text, TextInput, UnstyledButton } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlaylists } from "../providers/Playlist";
import { database } from "../services/database";
import type { CardVideo } from "../types/interfaces/Card";
import type { Playlist } from "../types/interfaces/Playlist";
import { isLocalPlaylist } from "../utils/playlistIdentity";
import { getPlaylistTitleErrorMessage } from "../utils/playlistTitleError";
import { Form } from "./Form";
import { Modal } from "./Modal";
import classes from "./ModalAddToPlaylist.module.css";
import { PlaylistThumbnail } from "./PlaylistThumbnail";

interface ModalAddToPlaylistProps {
  opened: boolean;
  onClose: () => void;
  video: CardVideo;
}

export const ModalAddToPlaylist: FC<ModalAddToPlaylistProps> = memo(
  ({ opened, onClose, video }) => {
    const { t } = useTranslation();

    return (
      <Modal
        opened={opened}
        onClose={onClose}
        centered
        size="md"
        title={t("modal.video.playlist.title")}
      >
        <Text size="sm" c="dimmed" lineClamp={1} mb="md">
          {video.title}
        </Text>
        {/* Mounted with the modal: starts afresh on every open. */}
        <PlaylistPicker video={video} />
      </Modal>
    );
  },
);

// Stays open: a video can go in several playlists.
const PlaylistPicker: FC<{ video: CardVideo }> = memo(({ video }) => {
  const { t } = useTranslation();
  // Newest first, like in the side menu.
  const playlists = usePlaylists().filter(isLocalPlaylist).reverse();

  return (
    <>
      <NewPlaylist video={video} startOpened={playlists.length === 0} />
      {playlists.length ? (
        <div
          role="group"
          aria-label={t("modal.video.playlist.your.label")}
          className={classes.list}
        >
          {playlists.map((playlist) => (
            <PlaylistItem key={playlist.ID} playlist={playlist} video={video} />
          ))}
        </div>
      ) : null}
    </>
  );
});

interface PlaylistItemProps {
  playlist: Playlist;
  video: CardVideo;
}

const PlaylistItem: FC<PlaylistItemProps> = memo(({ playlist, video }) => {
  const { t } = useTranslation();
  const isIn = (playlist.videos as CardVideo[]).some(
    ({ videoId }) => videoId === video.videoId,
  );

  const handleClick = async () => {
    const ID = playlist.ID as number;
    if (isIn) {
      await database.removeVideoFromPlaylist(ID, video.videoId);
    } else {
      await database.addVideoToPlaylist(ID, video);
    }
    notifications.show({
      title: playlist.title,
      message: t(
        isIn ? "modal.video.playlist.removed" : "modal.video.playlist.add",
      ),
    });
  };

  return (
    <UnstyledButton
      className={classes.item}
      aria-pressed={isIn}
      onClick={handleClick}
    >
      <span className={classes.thumbnail}>
        <PlaylistThumbnail playlist={playlist} />
      </span>
      <span className={classes.text}>
        <Text span display="block" size="sm" fw={600} truncate>
          {playlist.title}
        </Text>
        <Text span display="block" size="xs" c="dimmed">
          {t("card.videos", { count: playlist.videoCount })}
        </Text>
      </span>
      <span className={classes.check} data-checked={isIn || undefined}>
        {isIn ? <IconCheck size={16} stroke={2.5} /> : <IconPlus size={16} />}
      </span>
    </UnstyledButton>
  );
});

interface NewPlaylistProps {
  video: CardVideo;
  startOpened: boolean;
}

const NewPlaylist: FC<NewPlaylistProps> = memo(({ video, startOpened }) => {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(startOpened);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    try {
      await database.createPlaylist(title, [video]);
    } catch (caught) {
      const message = getPlaylistTitleErrorMessage(caught);
      if (!message) throw caught;
      setError(message);
      return;
    }
    notifications.show({
      title: title.trim(),
      message: t("modal.video.playlist.add"),
    });
    setTitle("");
    setOpened(false);
  };

  if (!opened) {
    return (
      <Button
        variant="default"
        radius="xl"
        fullWidth
        leftSection={<IconPlus size={16} />}
        onClick={() => setOpened(true)}
      >
        {t("modal.create.playlist.title")}
      </Button>
    );
  }

  return (
    <Form label="Form add to playlist" onSubmit={handleSubmit}>
      <div className={classes.form}>
        <TextInput
          // Opened by a click on "new playlist": typing is what comes next.
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          data-autofocus
          aria-label={t("modal.create.playlist.title")}
          placeholder={t("modal.create.playlist.title")}
          radius="xl"
          value={title}
          error={error}
          onChange={(event) => {
            setTitle(event.currentTarget.value);
            setError(null);
          }}
        />
        <Button type="submit" radius="xl" disabled={!title.trim()}>
          {t("add")}
        </Button>
      </div>
    </Form>
  );
});
