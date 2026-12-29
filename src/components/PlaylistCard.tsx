import { ActionIcon, Text, Title } from "@mantine/core";
import { IconPlayerPlayFilled, IconPlaylist } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { usePlayPlaylist } from "../hooks/usePlayPlaylist";
import type { CardPlaylist } from "../types/interfaces/Card";
import { getPlaylistImages, resolveImageUrl } from "../utils/cardImages";
import { getPlaylistIdentity } from "../utils/playlistIdentity";
import classes from "./Card.module.css";
import { Image } from "./Image";
import { PlaylistCardMenu } from "./PlaylistCardMenu";

interface PlaylistCardProps {
  playlist: CardPlaylist;
  currentInstanceUri: string;
}

export const PlaylistCard: FC<PlaylistCardProps> = memo(
  ({ playlist, currentInstanceUri }) => {
    const { t } = useTranslation();
    const identity = getPlaylistIdentity(playlist);
    const images = getPlaylistImages(playlist);

    return (
      <div className={classes.card}>
        {identity ? (
          <Link
            to={`/playlists/${identity.id}`}
            className={classes.link}
            aria-label={playlist.title}
          />
        ) : null}
        <div className={classes.cover}>
          {images.length ? (
            <div className={classes.mosaic} data-single={images.length === 1}>
              {images.map((image) => (
                <div key={image} className={classes.tile}>
                  <Image
                    src={resolveImageUrl(image, currentInstanceUri)}
                    alt=""
                    className={classes.image}
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className={classes.placeholder}>
              <IconPlaylist size={40} stroke={1.5} />
            </div>
          )}
          <span className={classes.badge}>
            {t("card.videos", { count: playlist.videoCount })}
          </span>
          {identity && (playlist.videos.length || playlist.videoCount > 0) ? (
            <ButtonPlay playlistId={identity.id} title={playlist.title} />
          ) : null}
        </div>
        <div className={classes.details}>
          <Title order={3} className={classes.title} title={playlist.title}>
            <Text span inherit lineClamp={2}>
              {playlist.title}
            </Text>
          </Title>
          <div className={classes.footer}>
            <Text size="xs" c="dimmed">
              {t(
                identity?.origin === "local"
                  ? "playlist.card.local"
                  : "playlist.card.remote",
              )}
            </Text>
            <div className={classes.menu}>
              <PlaylistCardMenu playlist={playlist} />
            </div>
          </div>
        </div>
      </div>
    );
  },
);

interface ButtonPlayProps {
  playlistId: number | string;
  title: string;
}

const ButtonPlay = memo(({ playlistId, title }: ButtonPlayProps) => {
  const { handlePlay, loading } = usePlayPlaylist();
  const { t } = useTranslation();

  return (
    <ActionIcon
      variant="white"
      c="black"
      radius="xl"
      size={36}
      className={classes.coverButton}
      loading={loading}
      onClick={() => handlePlay(playlistId)}
      aria-label={`${t("button.play")} ${title}`}
    >
      <IconPlayerPlayFilled size={16} />
    </ActionIcon>
  );
});
