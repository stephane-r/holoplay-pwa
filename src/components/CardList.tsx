import { Box } from "@mantine/core";
import { type FC, memo } from "react";
import { Virtuoso } from "react-virtuoso";

import { useGridColumns } from "../hooks/useGridColumns";
import { useScrollParent } from "../providers/ScrollParent";
import { useSettings } from "../providers/Settings";
import type { PlaylistId } from "../services/playback";
import type { Card as CardType, CardVideo } from "../types/interfaces/Card";
import type { Video } from "../types/interfaces/Video";
import { getCardTitle } from "../utils/card";
import classes from "./CardList.module.css";
import { ChannelCard } from "./ChannelCard";
import { PlaylistCard } from "./PlaylistCard";
import { VideoCard } from "./VideoCard";

interface CardListProps {
  label?: string;
  data: CardType[];
  scrollable?: boolean;
  // What plays after a video, when it isn't this list's own videos.
  queue?: CardVideo[];
  // The playlist whose videos are listed, if any.
  playlistId?: PlaylistId;
}

export const CardList: FC<CardListProps> = memo(
  ({ label, data, scrollable = false, queue, playlistId }) => {
    const { currentInstance } = useSettings();
    const scrollParent = useScrollParent();
    const columns = useGridColumns();

    if (!data.length) {
      return null;
    }

    const videoQueue = (queue ?? data).filter(
      (card) => card.type !== "playlist" && card.type !== "channel",
    ) as unknown as Video[];

    const renderCard = (card: CardType) => {
      switch (card.type) {
        case "playlist":
          return (
            <PlaylistCard
              playlist={card}
              currentInstanceUri={currentInstance?.uri ?? ""}
            />
          );
        case "channel":
          return (
            <ChannelCard
              channel={card}
              currentInstanceUri={currentInstance?.uri ?? ""}
            />
          );
        default:
          return (
            <VideoCard
              video={card}
              currentInstanceUri={currentInstance?.uri ?? ""}
              queue={videoQueue}
              playlistId={playlistId}
            />
          );
      }
    };

    if (scrollable) {
      return (
        <Box aria-label={label} role="list" className={classes.flexGrid}>
          {data.map((card, index) => (
            <Box
              key={`${document.location.pathname}—${getCardTitle(card)}-${index}`}
              role="listitem"
              className={classes.flexColumn}
            >
              {renderCard(card)}
            </Box>
          ))}
        </Box>
      );
    }

    // `null` only until AppContent's ref resolves, right after first mount.
    if (!scrollParent) {
      return null;
    }

    // Only the rows within the viewport (plus a small overscan margin) are
    // mounted, so long lists don't keep growing the DOM.
    //
    // Rows in a `Virtuoso` list, not `VirtuosoGrid`: the grid assumes every
    // item has the same size and applies the height of the first mounted card
    // to the whole list. Card heights vary here (channels, playlists, videos
    // with or without metadata), so the total height kept changing while
    // scrolling and threw the user back up. `Virtuoso` measures each row.
    //
    // `customScrollParent`: `.App-Content` scrolls, never the window (see
    // App.css).
    return (
      <div role="list" aria-label={label}>
        <Virtuoso
          customScrollParent={scrollParent}
          totalCount={Math.ceil(data.length / columns)}
          overscan={600}
          itemContent={(row) => (
            <div
              className={classes.gridRow}
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              }}
            >
              {data
                .slice(row * columns, (row + 1) * columns)
                .map((card, column) => (
                  <div key={column} role="listitem">
                    {renderCard(card)}
                  </div>
                ))}
            </div>
          )}
        />
      </div>
    );
  },
);
