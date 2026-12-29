import { Box } from "@mantine/core";
import { type FC, memo } from "react";
import { Virtuoso } from "react-virtuoso";

import { useGridColumns } from "../hooks/useGridColumns";
import { useScrollParent } from "../providers/ScrollParent";
import { useSettings } from "../providers/Settings";
import type { Card as CardType } from "../types/interfaces/Card";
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
}

export const CardList: FC<CardListProps> = memo(
  ({ label, data, scrollable = false }) => {
    const { currentInstance } = useSettings();
    const scrollParent = useScrollParent();
    const gridColumns = useGridColumns();

    if (!data.length) {
      return null;
    }

    const videoQueue = data.filter(
      (card) => card.type !== "playlist" && card.type !== "channel",
    ) as unknown as Video[];

    // Video cards are compact enough for two columns on phones; playlists
    // and channels aren't.
    const onlyVideos = videoQueue.length === data.length;
    const columns = onlyVideos ? Math.max(gridColumns, 2) : gridColumns;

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
              data-wide={
                card.type === "playlist" || card.type === "channel" || undefined
              }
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
