import { IconPlaylist } from "@tabler/icons-react";
import { type FC, memo } from "react";

import type { CardPlaylist } from "../types/interfaces/Card";
import { getPlaylistImages, resolveImageUrl } from "../utils/cardImages";
import classes from "./Card.module.css";
import { Image } from "./Image";

interface PlaylistArtworkProps {
  playlist: CardPlaylist;
  instanceUri: string;
}

// Fills its container.
export const PlaylistArtwork: FC<PlaylistArtworkProps> = memo(
  ({ playlist, instanceUri }) => {
    const images = getPlaylistImages(playlist);

    if (!images.length) {
      return (
        <div className={classes.placeholder}>
          <IconPlaylist size={40} stroke={1.5} />
        </div>
      );
    }

    return (
      <div className={classes.mosaic} data-single={images.length === 1}>
        {images.map((image) => (
          <div key={image} className={classes.tile}>
            <Image
              src={resolveImageUrl(image, instanceUri)}
              alt=""
              className={classes.image}
              loading="lazy"
            />
          </div>
        ))}
      </div>
    );
  },
);
