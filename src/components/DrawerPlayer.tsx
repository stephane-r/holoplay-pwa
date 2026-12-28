import {
  Box,
  Button,
  Card,
  Divider,
  Flex,
  ScrollArea,
  Space,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useStableNavigate } from "../providers/Navigate";
import { usePlayerUrl, usePlayerVideo } from "../providers/Player";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import type { Video } from "../types/interfaces/Video";
import { formatedCardVideo } from "../utils/formatData";
import { ButtonDevicesAvailable } from "./ButtonDevicesAvailable";
import { ButtonDownload } from "./ButtonDownload";
import { ButtonFavorite } from "./ButtonFavorite";
import { ButtonPlayerModeVideo } from "./ButtonPlayerModeVideo";
import { ButtonRepeat } from "./ButtonRepeat";
import { ButtonShare } from "./ButtonShare";
import classes from "./DrawerPlayer.module.css";
import { ButtonVolume } from "./Player";
import { PlayerActions } from "./PlayerActions";
import { PlayerBackground } from "./PlayerBackground";
import { PlayerLoadingOverlay } from "./PlayerLoadingOverlay";
import { PlayerProgress } from "./PlayerProgress";
import { VideoList } from "./VideoList";

export const DrawerPlayer = memo(() => {
  const playerUrl = usePlayerUrl();
  const { queue: playerPlaylist } = usePlaybackService();
  const { t } = useTranslation();

  const cardStyles = {
    width: playerUrl ? 500 : 0,
    opacity: playerUrl ? 1 : 0,
    boxShadow: "0 -10px 10px rgb(0 0 0 / 20%)",
  };

  return (
    <Card className={classes.card} style={cardStyles} radius={0} p={0}>
      <PlayerBackground />
      <Box>
        <Box p="xl" pos="relative">
          <Title order={3}>{t("drawer.player.title")}</Title>
          <Space h={36} />
          <DrawerPlayerVideo />
          <PlayerLoadingOverlay />
          <Space h="md" />
        </Box>
        <Divider />
        <Space h="md" />
        <Box p="xl">
          <Title order={3}>{t("drawer.player.queue")}</Title>
        </Box>
        <Box p="xs">
          <ScrollArea className={classes.scrollArea}>
            <VideoList videos={playerPlaylist} />
          </ScrollArea>
        </Box>
      </Box>
    </Card>
  );
});

interface DrawerPlayerVideoProps {
  // The mobile player renders the artwork itself, to animate it between
  // the mini bar and the full player (see MobilePlayer.tsx).
  hideThumbnail?: boolean;
}

export const DrawerPlayerVideo = memo(
  ({ hideThumbnail = false }: DrawerPlayerVideoProps) => {
    const { video } = usePlayerVideo() as { video: Video };

    return (
      <>
        <Flex justify="center" align="center" direction="column">
          <VideoInformations hideThumbnail={hideThumbnail} />
          <Space h="md" />
          <ButtonDevicesAvailable variant="text" />
          <Space h="md" />
          <Flex gap="md">
            <ButtonDownload iconSize={16} />
            <ButtonShare iconSize={16} />
            <ButtonPlayerModeVideo render="button" iconSize={16} />
            <ButtonVolume />
          </Flex>
          <Space h="xl" />
          <Flex className={classes.progressContainer} data-player-progress>
            <PlayerProgress />
          </Flex>
          <Space h="xl" />
          <Flex align="center" gap="xl">
            <ButtonRepeat iconSize={16} />
            <PlayerActions />
            <ButtonFavorite
              card={formatedCardVideo(video)}
              variant="transparent"
            />
          </Flex>
        </Flex>
      </>
    );
  },
);

const VideoInformations = memo(({ hideThumbnail }: DrawerPlayerVideoProps) => {
  const { video, thumbnailUrl } = usePlayerVideo();
  const [descriptionLineClamp, setDescriptionLineClamp] = useState<
    number | undefined
  >(1);
  const navigate = useStableNavigate();

  if (!video) {
    return null;
  }

  const handleToggleDescription = () => {
    setDescriptionLineClamp(descriptionLineClamp ? undefined : 1);
  };

  // Not every video has a maxresdefault thumbnail (assuming it did
  // crashed the drawer).
  const imageUrl =
    video.videoThumbnails?.find(
      (thumbnail) => thumbnail.quality === "maxresdefault",
    )?.url ?? thumbnailUrl;

  return (
    <Box style={{ textAlign: "center", maxWidth: 400 }}>
      {hideThumbnail || !imageUrl ? null : (
        <img src={imageUrl} alt={video.title} className={classes.thumbnail} />
      )}
      <div>
        {/* data-player-title: the mobile player animates its title from
            the mini bar to here (see useBottomSheet). */}
        <Text c="white" data-player-title>
          <strong>{video.title}</strong>
        </Text>
        <UnstyledButton
          mah={120}
          style={{ overflow: "auto" }}
          onClick={handleToggleDescription}
        >
          <Text lineClamp={descriptionLineClamp} size="sm" mt="xs">
            {video.description}
          </Text>
        </UnstyledButton>
        <Button
          variant="subtle"
          onClick={() =>
            navigate(
              `/channels/${video.authorId}?title=${encodeURIComponent(video.author)}`,
            )
          }
          radius="md"
        >
          {video.author}
        </Button>
      </div>
    </Box>
  );
});
