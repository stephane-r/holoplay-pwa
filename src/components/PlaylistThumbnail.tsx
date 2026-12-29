import { IconPlaylist } from "@tabler/icons-react";
import { type FC, memo } from "react";

import { useSettings } from "../providers/Settings";
import type { Playlist } from "../types/interfaces/Playlist";
import { getPlaylistImages, resolveImageUrl } from "../utils/cardImages";
import { formatedCardPlaylist } from "../utils/formatData";
import cardClasses from "./Card.module.css";
import { Image } from "./Image";

// A single image, for small sizes; fills its container.
export const PlaylistThumbnail: FC<{ playlist: Playlist }> = memo(
  ({ playlist }) => {
    const { currentInstance } = useSettings();
    const [image] = getPlaylistImages(formatedCardPlaylist(playlist));

    return image ? (
      <Image
        key={image}
        src={resolveImageUrl(image, currentInstance?.uri ?? "")}
        alt=""
        className={cardClasses.image}
      />
    ) : (
      <IconPlaylist size={18} stroke={1.5} />
    );
  },
);
