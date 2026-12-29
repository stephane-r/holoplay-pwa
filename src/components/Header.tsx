import { Box, Flex } from "@mantine/core";
import { memo } from "react";

import { ColorScheme } from "./ColorScheme";
import classes from "./Header.module.css";
import { SearchBar } from "./SearchBar";
import { SyncActionIcon } from "./SyncActionIcon";

export const Header = memo(() => {
  return (
    <header className={classes.container}>
      <div className={classes.content}>
        <SearchBar />
        <Flex gap={4}>
          <SyncActionIcon />
          <Box visibleFrom="sm">
            <ColorScheme />
          </Box>
        </Flex>
      </div>
    </header>
  );
});
