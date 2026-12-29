import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlaylists } from "../providers/Playlist";
import { usePlaybackService } from "../services/playback/usePlaybackService";
import { getPlaylistIdentity } from "../utils/playlistIdentity";
import { PlaylistThumbnail } from "./PlaylistThumbnail";
import { SidebarGroup } from "./SidebarGroup";
import { SidebarLink } from "./SidebarLink";

const MAX_PLAYLISTS = 5;

interface SidebarPlaylistsProps {
  collapsed: boolean;
}

// The playlists added last, newest first.
export const SidebarPlaylists: FC<SidebarPlaylistsProps> = memo(
  ({ collapsed }) => {
    const { t } = useTranslation();
    const { playlistId } = usePlaybackService();
    const playlists = usePlaylists().slice(-MAX_PLAYLISTS).reverse();

    if (!playlists.length) return null;

    return (
      <SidebarGroup title={t("navigation.my-playlists")} collapsed={collapsed}>
        {playlists.map((playlist) => {
          const identity = getPlaylistIdentity(playlist);
          if (!identity) return null;

          return (
            <SidebarLink
              key={identity.id}
              label={playlist.title}
              path={`/playlists/${identity.id}`}
              // A route gives the id as a string, a local playlist as a number.
              playing={
                playlistId !== null &&
                String(playlistId) === String(identity.id)
              }
              collapsed={collapsed}
              icon={<PlaylistThumbnail playlist={playlist} />}
            />
          );
        })}
      </SidebarGroup>
    );
  },
);
