import { IconPlaylist } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { usePlaylists } from "../providers/Playlist";
import { useSettings } from "../providers/Settings";
import { getPlaylistImages, resolveImageUrl } from "../utils/cardImages";
import { formatedCardPlaylist } from "../utils/formatData";
import { getPlaylistIdentity } from "../utils/playlistIdentity";
import { Image } from "./Image";
import { SidebarGroup } from "./SidebarGroup";
import { SidebarLink } from "./SidebarLink";
import classes from "./SidebarPlaylists.module.css";

const MAX_PLAYLISTS = 5;

interface SidebarPlaylistsProps {
  collapsed: boolean;
}

// The playlists added last, newest first.
export const SidebarPlaylists: FC<SidebarPlaylistsProps> = memo(
  ({ collapsed }) => {
    const { t } = useTranslation();
    const { currentInstance } = useSettings();
    const playlists = usePlaylists()
      .slice(-MAX_PLAYLISTS)
      .reverse()
      .map(formatedCardPlaylist);

    if (!playlists.length) return null;

    return (
      <SidebarGroup title={t("navigation.my-playlists")} collapsed={collapsed}>
        {playlists.map((playlist) => {
          const identity = getPlaylistIdentity(playlist);
          if (!identity) return null;

          const [image] = getPlaylistImages(playlist);

          return (
            <SidebarLink
              key={identity.id}
              label={playlist.title}
              path={`/playlists/${identity.id}`}
              collapsed={collapsed}
              icon={
                <span className={classes.artwork}>
                  {image ? (
                    <Image
                      key={image}
                      src={resolveImageUrl(image, currentInstance?.uri ?? "")}
                      alt=""
                      className={classes.image}
                    />
                  ) : (
                    <IconPlaylist size={16} stroke={1.5} />
                  )}
                </span>
              }
            />
          );
        })}
      </SidebarGroup>
    );
  },
);
