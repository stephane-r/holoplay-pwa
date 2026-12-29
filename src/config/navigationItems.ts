import {
  IconHeart,
  IconHeartFilled,
  IconHistory,
  IconHome2,
  IconHome2Filled,
  IconInfoCircle,
  IconInfoCircleFilled,
  IconPlaylist,
  IconPlaylistFilled,
  IconSearch,
  IconSearchFilled,
  IconSettings,
  IconSettingsFilled,
  IconTrendingUp,
  IconUsers,
} from "@tabler/icons-react";
import type { ComponentType } from "react";

import type { RoutePath } from "../components/NavbarLink";

export type NavigationSurface = "desktop" | "mobile";

export type NavigationSection = "discover" | "library" | "secondary";

export interface NavigationItem {
  id: string;
  icon: ComponentType<{ size?: number; stroke?: number }>;
  // On the current page, where the icon exists filled.
  activeIcon?: ComponentType<{ size?: number }>;
  translationKey: string;
  activePath: RoutePath;
  // "discover" and "library" are the two titled groups of the desktop menu
  // (on mobile: bottom bar / top of the "More" drawer); "secondary" items
  // go below (bottom of the menu, bottom of the drawer).
  section: NavigationSection;
  surfaces: NavigationSurface[];
  // Mobile only: in the bottom bar rather than in the "More" drawer.
  inMobileBar?: boolean;
}

// Single source of truth for every nav entry and which surface(s) it
// appears on. Desktop shows everything in one list; mobile splits the
// same set across the bottom bar (`inMobileBar`) and the "More" drawer (the
// rest) — before this, each surface hardcoded
// its own list, so adding a route meant remembering to update up to 3
// files, and they had already drifted (e.g. the drawer's Trending link
// didn't preserve the current filters the way the desktop one did).
export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: "dashboard",
    icon: IconHome2,
    activeIcon: IconHome2Filled,
    translationKey: "navigation.dashboard",
    activePath: "/",
    section: "discover",
    surfaces: ["desktop", "mobile"],
    inMobileBar: true,
  },
  {
    id: "search",
    icon: IconSearch,
    activeIcon: IconSearchFilled,
    translationKey: "navigation.search",
    activePath: "/search",
    section: "discover",
    surfaces: ["desktop", "mobile"],
    inMobileBar: true,
  },
  {
    id: "trending",
    icon: IconTrendingUp,
    translationKey: "navigation.trending",
    activePath: "/trending",
    section: "discover",
    surfaces: ["desktop", "mobile"],
  },
  {
    id: "most-popular",
    icon: IconUsers,
    translationKey: "navigation.most-popular",
    activePath: "/most-popular",
    section: "discover",
    surfaces: ["desktop", "mobile"],
  },
  {
    id: "favorites",
    icon: IconHeart,
    activeIcon: IconHeartFilled,
    translationKey: "navigation.favorites",
    activePath: "/favorites",
    section: "library",
    surfaces: ["desktop", "mobile"],
    inMobileBar: true,
  },
  {
    id: "playlists",
    icon: IconPlaylist,
    activeIcon: IconPlaylistFilled,
    translationKey: "navigation.playlists",
    activePath: "/playlists",
    section: "library",
    surfaces: ["desktop", "mobile"],
    inMobileBar: true,
  },
  {
    id: "history",
    icon: IconHistory,
    translationKey: "navigation.history",
    activePath: "/history",
    section: "library",
    surfaces: ["desktop", "mobile"],
  },
  {
    id: "about",
    icon: IconInfoCircle,
    activeIcon: IconInfoCircleFilled,
    translationKey: "navigation.about",
    activePath: "/about",
    section: "secondary",
    surfaces: ["desktop", "mobile"],
  },
  {
    id: "settings",
    icon: IconSettings,
    activeIcon: IconSettingsFilled,
    translationKey: "navigation.settings",
    activePath: "/settings",
    section: "secondary",
    surfaces: ["desktop", "mobile"],
  },
];

export const getNavigationItemsForSurface = (surface: NavigationSurface) =>
  NAVIGATION_ITEMS.filter((item) => item.surfaces.includes(surface));
