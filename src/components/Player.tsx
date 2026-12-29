import {
  Box,
  Drawer,
  Flex,
  Menu,
  ScrollArea,
  Space,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconDots, IconPlaylist } from "@tabler/icons-react";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerSurface } from "../hooks/usePlayerSurface";
import { useStableNavigate } from "../providers/Navigate";
import { usePlayerUrl, usePlayerVideo } from "../providers/Player";
import { useSettings } from "../providers/Settings";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import { getSmallArtworkUrl } from "../utils/getArtworkUrl";
import { ButtonDevicesAvailable } from "./ButtonDevicesAvailable";
import { DownloadSubMenu } from "./ButtonDownload";
import { ButtonFavorite } from "./ButtonFavorite";
import { ButtonPlayerModeVideo } from "./ButtonPlayerModeVideo";
import { ButtonRepeat } from "./ButtonRepeat";
import { ShareSubMenu } from "./ButtonShare";
import { ChapterList } from "./ChapterList";
import classes from "./Player.module.css";
import { PlayerActions } from "./PlayerActions";
import { PlayerBackground } from "./PlayerBackground";
import {
  type PlayerDrawerView,
  PlayerDrawerViewToggle,
} from "./PlayerDrawerViewToggle";
import { PlayerIconButton } from "./PlayerIconButton";
import { PlayerLoadingOverlay } from "./PlayerLoadingOverlay";
import { PlayerProgress } from "./PlayerProgress";
import { VideoList } from "./VideoList";
import { VolumeControl } from "./VolumeControl";

// Desktop player bar: what plays on the left, controls in the centre,
// everything else on the right.
export const Player = memo(() => {
  const showPlayerBar = useMediaQuery("(max-width: 2140px)");
  const surface = usePlayerSurface();

  return (
    <Box
      role="dialog"
      aria-label="Player"
      className={`${classes.container} ${surface.className}`}
      style={surface.style}
      data-visible={showPlayerBar}
    >
      <PlayerLoadingOverlay />
      {showPlayerBar ? (
        <>
          <PlayerBackground />
          <div className={classes.content}>
            <VideoInformations />
            <div className={classes.center}>
              <div className={classes.controls}>
                <ButtonRepeat />
                <PlayerActions />
                <ButtonFavorite render="player" iconSize={20} />
              </div>
              <PlayerProgress />
            </div>
            <Flex align="center" justify="flex-end" gap={4}>
              <ButtonDevicesAvailable />
              <PlayerPlaylist />
              <VolumeControl />
              <MoreMenu />
            </Flex>
          </div>
        </>
      ) : null}
    </Box>
  );
});

const VideoInformations = memo(() => {
  const { video, thumbnailUrl } = usePlayerVideo();
  const { currentInstance } = useSettings();
  const navigate = useStableNavigate();

  // Keeps the grid's first column.
  if (!video) return <div />;

  return (
    <Flex align="center" gap="sm" miw={0}>
      <img
        src={
          getSmallArtworkUrl(video, currentInstance?.uri) ??
          thumbnailUrl ??
          undefined
        }
        alt=""
        className={classes.thumbnail}
      />
      <Box miw={0}>
        <Text size="sm" fw={600} lineClamp={1} title={video.title}>
          {video.title}
        </Text>
        <UnstyledButton
          className={classes.author}
          onClick={() =>
            navigate(
              `/channels/${video.authorId}?title=${encodeURIComponent(video.author)}`,
            )
          }
        >
          {video.author}
        </UnstyledButton>
      </Box>
    </Flex>
  );
});

const PlayerPlaylist = memo(() => {
  const [opened, setOpened] = useState(false);
  const [view, setView] = useState<PlayerDrawerView>("queue");
  const { queue: videosPlaylist } = usePlaybackService();
  const { video } = usePlayerVideo();
  const { t } = useTranslation();

  const chapters = video?.chapters ?? [];

  return (
    <>
      <Drawer
        opened={opened}
        onClose={() => setOpened(false)}
        title={t("player.next.song")}
        padding="xl"
        position="right"
        size="xl"
      >
        {chapters.length > 0 ? (
          <>
            <PlayerDrawerViewToggle value={view} onChange={setView} />
            <Space h="md" />
          </>
        ) : null}
        <ScrollArea style={{ height: "calc(100vh - 80px)" }}>
          {view === "chapters" && chapters.length > 0 ? (
            <ChapterList chapters={chapters} />
          ) : (
            <VideoList videos={videosPlaylist} />
          )}
        </ScrollArea>
      </Drawer>
      <PlayerIconButton
        label={t("player.queue")}
        onClick={() => setOpened(true)}
      >
        <IconPlaylist size={20} />
      </PlayerIconButton>
    </>
  );
});

export const PlayerSpace = memo(() => {
  const playerUrl = usePlayerUrl();

  return <Box className={classes.spacer} data-visible={Boolean(playerUrl)} />;
});

const MoreMenu = memo(() => {
  const { t } = useTranslation();

  return (
    <Menu shadow="md" width={220} position="top-end">
      <Menu.Target>
        <PlayerIconButton label={t("player.more")}>
          <IconDots size={20} />
        </PlayerIconButton>
      </Menu.Target>
      <Menu.Dropdown>
        <ButtonPlayerModeVideo render="menu" />
        <DownloadSubMenu />
        <ShareSubMenu />
      </Menu.Dropdown>
    </Menu>
  );
});
