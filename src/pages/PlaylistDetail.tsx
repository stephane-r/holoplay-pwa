import { Button } from "@mantine/core";
import { IconPlaylist } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { ButtonFavorite } from "../components/ButtonFavorite";
import { DetailHeader, DetailHeaderSkeleton } from "../components/DetailHeader";
import { ButtonExploreGenres, EmptyState } from "../components/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { PageHeader } from "../components/PageHeader";
import { PlayAllButtons } from "../components/PlayAllButtons";
import { PlaylistArtwork } from "../components/PlaylistArtwork";
import { PlaylistCardMenu } from "../components/PlaylistCardMenu";
import { SortableTrackList } from "../components/SortableTrackList";
import { TrackList } from "../components/TrackList";
import { TrackListSkeleton } from "../components/TrackListSkeleton";
import { useGetPlaylist } from "../hooks/useGetPlaylist";
import { useIsLocalPlaylist } from "../hooks/useIsLocalPlaylist";
import { useStableNavigate } from "../providers/Navigate";
import { useSettings } from "../providers/Settings";
import type { CardVideo } from "../types/interfaces/Card";
import type { Playlist } from "../types/interfaces/Playlist";
import type { Video } from "../types/interfaces/Video";
import { formatedCardPlaylist } from "../utils/formatData";
import { formatDuration } from "../utils/formatDuration";
import { getPlaylistIdentity } from "../utils/playlistIdentity";

export const PlaylistDetailPage = memo(() => {
  return (
    <div>
      <PageContainer />
    </div>
  );
});

const PageContainer = memo(() => {
  const { playlistId } = useIsLocalPlaylist();
  const state = useGetPlaylist(playlistId as string | number);
  const { t } = useTranslation();

  if (state.status === "loading") {
    return (
      <>
        <DetailHeaderSkeleton />
        <TrackListSkeleton />
      </>
    );
  }

  if (state.status === "error") {
    return state.error === "not-found" ? (
      <>
        <PageHeader title={t("playlist.not.found")} canGoBack />
        <EmptyState
          icon={IconPlaylist}
          title={t("playlist.not.found")}
          message={t("playlist.not.found.message")}
          action={
            <Button component={Link} to="/playlists" radius="xl">
              {t("page.playlists.title")}
            </Button>
          }
        />
      </>
    ) : (
      <>
        <PageHeader title={t("playlist.card.remote")} canGoBack />
        <ErrorState onRetry={state.retry} detail={state.detail} />
      </>
    );
  }

  const { playlist } = state;
  const videos = playlist.videos as CardVideo[];
  const identity = getPlaylistIdentity(playlist);

  return (
    <>
      <PlaylistHeader playlist={playlist} />
      {playlist.videos.length === 0 ? (
        <EmptyState
          testId="playlist-empty"
          icon={IconPlaylist}
          title={t("playlist.empty.title")}
          message={t("playlist.empty.message")}
          action={<ButtonExploreGenres />}
        />
      ) : identity?.origin === "local" ? (
        // Another playlist starts over (order being saved, drag).
        <SortableTrackList
          key={identity.id}
          videos={videos}
          playlistId={identity.id}
        />
      ) : (
        <TrackList videos={videos} playlistId={identity?.id} />
      )}
    </>
  );
});

const PlaylistHeader = memo(({ playlist }: { playlist: Playlist }) => {
  const { t, i18n } = useTranslation();
  const { currentInstance } = useSettings();
  const navigate = useStableNavigate();
  const card = formatedCardPlaylist(playlist);
  const videos = playlist.videos as Video[];

  // Instances only send the first videos of a long playlist: no total then.
  const isComplete = videos.length >= playlist.videoCount;
  const duration = videos.reduce(
    (total, { lengthSeconds }) => total + (lengthSeconds || 0),
    0,
  );

  return (
    <DetailHeader
      title={playlist.title}
      artwork={
        <PlaylistArtwork
          playlist={card}
          instanceUri={currentInstance?.uri ?? ""}
        />
      }
      details={[
        playlist.author,
        t("card.videos", { count: playlist.videoCount }),
        isComplete && duration > 0
          ? formatDuration(duration, i18n.language)
          : null,
      ]}
      description={playlist.description}
      actions={
        <>
          <PlayAllButtons
            videos={videos}
            playlistId={getPlaylistIdentity(playlist)?.id}
          />
          <ButtonFavorite card={card} radius="xl" />
          <PlaylistCardMenu
            playlist={card}
            withFavorite={false}
            variant="default"
            onDeleted={() => navigate("/playlists", { replace: true })}
          />
        </>
      }
    />
  );
});
