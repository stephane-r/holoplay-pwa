import { ActionIcon, AppShell, Tooltip } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
} from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import {
  type NavigationSection,
  getNavigationItemsForSurface,
} from "../config/navigationItems";
import { useFavorite } from "../providers/Favorite";
import { usePlaylists } from "../providers/Playlist";
import { useSearchUrl } from "../providers/Search";
import { useTrendingUrl } from "../providers/TrendingFilters";
import { Logo } from "./Logo";
import classes from "./Navigation.module.css";
import { PlayerSpace } from "./Player";
import { SidebarGroup } from "./SidebarGroup";
import { SidebarLink } from "./SidebarLink";
import { SidebarPlaylists } from "./SidebarPlaylists";

const WIDTH = 236;
const COLLAPSED_WIDTH = 76;

const DESKTOP_ITEMS = getNavigationItemsForSurface("desktop");

export const Navigation = memo(() => {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useLocalStorage({
    key: "navigation-collapsed",
    defaultValue: false,
    // Read synchronously, or a folded menu would open then fold on load.
    getInitialValueInEffect: false,
  });
  // Search and Trending lead to a URL that carries the current query/filters
  // rather than to their bare `activePath`.
  const urlOverrides: Partial<Record<string, string>> = {
    search: useSearchUrl(),
    trending: useTrendingUrl(),
  };

  const counts: Partial<Record<string, number>> = {
    favorites: useFavorite().cards.length,
    playlists: usePlaylists().length,
  };

  const renderLinks = (section: NavigationSection) =>
    DESKTOP_ITEMS.filter((item) => item.section === section).map(
      ({
        id,
        icon: Icon,
        activeIcon: ActiveIcon,
        translationKey,
        activePath,
      }) => (
        <SidebarLink
          key={id}
          icon={<Icon size={18} stroke={1.5} />}
          activeIcon={
            ActiveIcon ? (
              <ActiveIcon size={18} />
            ) : (
              <Icon size={18} stroke={2.25} />
            )
          }
          count={counts[id]}
          label={t(translationKey)}
          path={activePath}
          url={urlOverrides[id]}
          collapsed={collapsed}
        />
      ),
    );

  const toggleLabel = t(
    collapsed ? "navigation.expand" : "navigation.collapse",
  );

  return (
    <AppShell.Navbar
      aria-label="App navigation"
      w={collapsed ? COLLAPSED_WIDTH : WIDTH}
      className={classes.navbar}
    >
      <div className={classes.top} data-collapsed={collapsed}>
        <Logo nameHidden={collapsed} />
        <Tooltip label={toggleLabel} position="right">
          <ActionIcon
            variant="subtle"
            color="gray"
            size={40}
            radius="md"
            className={classes.toggle}
            onClick={() => setCollapsed((state) => !state)}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <IconLayoutSidebarLeftExpand size={20} stroke={1.5} />
            ) : (
              <IconLayoutSidebarLeftCollapse size={20} stroke={1.5} />
            )}
          </ActionIcon>
        </Tooltip>
      </div>
      {/* Scrolls on its own when the window is too short. */}
      <div className={classes.groups}>
        <SidebarGroup title={t("navigation.discover")} collapsed={collapsed}>
          {renderLinks("discover")}
        </SidebarGroup>
        <SidebarGroup title={t("navigation.library")} collapsed={collapsed}>
          {renderLinks("library")}
        </SidebarGroup>
        <SidebarPlaylists collapsed={collapsed} />
      </div>
      <div className={classes.bottom}>{renderLinks("secondary")}</div>
      <PlayerSpace />
    </AppShell.Navbar>
  );
});
