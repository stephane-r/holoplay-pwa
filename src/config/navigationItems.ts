import {
  IconHeart,
  IconHistory,
  IconHome2,
  IconInfoCircle,
  IconPlaylist,
  IconSearch,
  IconSettings,
  IconTrendingUp,
  IconUsers,
} from "@tabler/icons-react";
import type { ComponentType } from "react";

import type { RoutePath } from "../components/NavbarLink";

export type NavigationSurface = "desktop" | "mobile";

export type NavigationSection = "discover" | "library" | "secondary";

export interface NavigationItem {
  id: string;
  icon: ComponentType<{ stroke?: number }>;
  translationKey: string;
  activePath: RoutePath;
  // "discover" and "library" are the two titled groups of the desktop menu
  // (on mobile: bottom bar / top of the "More" drawer); "secondary" items
  // go below (bottom of the menu, bottom of the drawer).
  section: NavigationSection;
  surfaces: NavigationSurface[];
  // Mobile only: order in which items earn a slot in the bottom bar when
  // there's room (lowest first) — whatever doesn't fit goes in the "More"
  // drawer. Items without one always live in the drawer.
  mobileBarPriority?: number;
}

// Single source of truth for every nav entry and which surface(s) it
// appears on. Desktop shows everything in one list; mobile splits the
// same set across the bottom bar (as many primary items as the screen
// width allows, by `mobileBarPriority`) and the "More" drawer (the rest) — before this, each surface hardcoded
// its own list, so adding a route meant remembering to update up to 3
// files, and they had already drifted (e.g. the drawer's Trending link
// didn't preserve the current filters the way the desktop one did).
export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: "dashboard",
    icon: IconHome2,
    translationKey: "navigation.dashboard",
    activePath: "/",
    section: "discover",
    surfaces: ["desktop", "mobile"],
    mobileBarPriority: 1,
  },
  {
    id: "search",
    icon: IconSearch,
    translationKey: "navigation.search",
    activePath: "/search",
    section: "discover",
    surfaces: ["desktop", "mobile"],
    mobileBarPriority: 2,
  },
  {
    id: "trending",
    icon: IconTrendingUp,
    translationKey: "navigation.trending",
    activePath: "/trending",
    section: "discover",
    surfaces: ["desktop", "mobile"],
    mobileBarPriority: 6,
  },
  {
    id: "most-popular",
    icon: IconUsers,
    translationKey: "navigation.most-popular",
    activePath: "/most-popular",
    section: "discover",
    surfaces: ["desktop", "mobile"],
    mobileBarPriority: 7,
  },
  {
    id: "favorites",
    icon: IconHeart,
    translationKey: "navigation.favorites",
    activePath: "/favorites",
    section: "library",
    surfaces: ["desktop", "mobile"],
    mobileBarPriority: 3,
  },
  {
    id: "playlists",
    icon: IconPlaylist,
    translationKey: "navigation.playlists",
    activePath: "/playlists",
    section: "library",
    surfaces: ["desktop", "mobile"],
    mobileBarPriority: 4,
  },
  {
    id: "history",
    icon: IconHistory,
    translationKey: "navigation.history",
    activePath: "/history",
    section: "library",
    surfaces: ["desktop", "mobile"],
    mobileBarPriority: 5,
  },
  {
    id: "about",
    icon: IconInfoCircle,
    translationKey: "navigation.about",
    activePath: "/about",
    section: "secondary",
    surfaces: ["desktop", "mobile"],
  },
  {
    id: "settings",
    icon: IconSettings,
    translationKey: "navigation.settings",
    activePath: "/settings",
    section: "secondary",
    surfaces: ["desktop", "mobile"],
  },
];

export const getNavigationItemsForSurface = (surface: NavigationSurface) =>
  NAVIGATION_ITEMS.filter((item) => item.surfaces.includes(surface));

// Splits the mobile items between the bottom bar and the "More" drawer,
// given how many item slots the bar has room for (the "More" button's own
// slot excluded). Both keep the canonical NAVIGATION_ITEMS order.
export const getMobileNavigationItems = (barSlots: number) => {
  const items = getNavigationItemsForSurface("mobile");
  const barIds = new Set(
    items
      .filter((item) => item.mobileBarPriority !== undefined)
      .sort(
        (a, b) =>
          (a.mobileBarPriority as number) - (b.mobileBarPriority as number),
      )
      .slice(0, Math.max(0, barSlots))
      .map((item) => item.id),
  );

  return {
    bar: items.filter((item) => barIds.has(item.id)),
    drawer: items.filter((item) => !barIds.has(item.id)),
  };
};
