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
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import { IconChevronUp, IconDots, IconPlaylist } from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { usePlayerSurface } from "../hooks/usePlayerSurface";
import { useStableNavigate } from "../providers/Navigate";
import { usePlayerUrl, usePlayerVideo } from "../providers/Player";
import { usePlayerMode } from "../providers/PlayerMode";
import { useSettings } from "../providers/Settings";
import { getSmallArtworkUrl } from "../utils/getArtworkUrl";
import { ButtonDevicesAvailable } from "./ButtonDevicesAvailable";
import { DownloadSubMenu } from "./ButtonDownload";
import { ButtonExpandPlayer } from "./ButtonExpandPlayer";
import { ButtonFavorite } from "./ButtonFavorite";
import { ButtonPlayerModeVideo } from "./ButtonPlayerModeVideo";
import { ButtonRepeat } from "./ButtonRepeat";
import { ShareSubMenu } from "./ButtonShare";
import { ChapterList } from "./ChapterList";
import { NowPlaying } from "./NowPlaying";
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
import { QueueList } from "./QueueList";
import { VolumeControl } from "./VolumeControl";

// Desktop player bar: what plays on the left, controls in the centre,
// everything else on the right.
export const Player = memo(() => {
  const showPlayerBar = useMediaQuery("(max-width: 2140px)");
  const surface = usePlayerSurface();
  const [expanded, { open, close }] = useDisclosure(false);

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
            <VideoInformations onExpand={open} />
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
              <ButtonExpandPlayer onClick={open} />
            </Flex>
          </div>
          <NowPlaying opened={expanded} onClose={close} />
        </>
      ) : null}
    </Box>
  );
});

interface VideoInformationsProps {
  onExpand: () => void;
}

const VideoInformations: FC<VideoInformationsProps> = memo(({ onExpand }) => {
  const { video, thumbnailUrl } = usePlayerVideo();
  const { currentInstance } = useSettings();
  const playerMode = usePlayerMode();
  const navigate = useStableNavigate();
  const { t } = useTranslation();

  // Keeps the grid's first column.
  if (!video) return <div />;

  return (
    <Flex align="center" gap="sm" miw={0}>
      <UnstyledButton
        className={classes.expand}
        // The full-screen view would cover the floating video.
        disabled={playerMode === "video"}
        onClick={onExpand}
        title={t("player.expand")}
        aria-label={t("player.expand")}
      >
        <img
          src={
            getSmallArtworkUrl(video, currentInstance?.uri) ??
            thumbnailUrl ??
            undefined
          }
          alt=""
          className={classes.thumbnail}
        />
        <span className={classes.expandIcon} aria-hidden>
          <IconChevronUp size={24} />
        </span>
      </UnstyledButton>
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
  const { video } = usePlayerVideo();
  // Rendered outside of the player's bar: it needs its own.
  const surface = usePlayerSurface();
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
        classNames={{
          content: `${classes.drawer} ${surface.className} ${surface.gradientClassName}`,
          header: classes.drawerHeader,
          body: classes.drawerBody,
          close: classes.drawerClose,
        }}
        styles={{ content: surface.style }}
      >
        {chapters.length > 0 ? (
          <>
            <PlayerDrawerViewToggle value={view} onChange={setView} />
            <Space h="md" />
          </>
        ) : null}
        <ScrollArea
          className={classes.drawerList}
          scrollbars="y"
          // Keeps the playback shortcuts (see usePlaybackShortcuts).
          data-player-queue
        >
          {view === "chapters" && chapters.length > 0 ? (
            <ChapterList chapters={chapters} />
          ) : (
            <QueueList />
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
