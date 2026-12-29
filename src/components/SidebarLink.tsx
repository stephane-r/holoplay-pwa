import { Tooltip } from "@mantine/core";
import { type FC, type ReactNode, memo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { Equalizer } from "./Equalizer";
import classes from "./SidebarLink.module.css";

interface SidebarLinkProps {
  // Drawn in a tile: an icon, or an image filling it.
  icon: ReactNode;
  // Replaces the icon on the current page.
  activeIcon?: ReactNode;
  label: string;
  // Decides whether the link is the current page.
  path: string;
  // Where it leads, if different from `path` (e.g. a search URL that carries
  // the current query).
  url?: string;
  // How many items the page has; not shown when empty.
  count?: number;
  // What plays comes from here.
  playing?: boolean;
  // Icon only, with its name in a tooltip.
  collapsed: boolean;
}

export const SidebarLink: FC<SidebarLinkProps> = memo(
  ({
    icon,
    activeIcon = icon,
    label,
    path,
    url,
    count,
    playing = false,
    collapsed,
  }) => {
    const { t } = useTranslation();
    const { pathname } = useLocation();
    const active = pathname === path;

    return (
      <Tooltip label={label} position="right" disabled={!collapsed}>
        <Link
          to={url ?? path}
          className={classes.link}
          data-collapsed={collapsed}
          aria-label={playing ? `${label} (${t("navigation.playing")})` : label}
          aria-current={active ? "page" : undefined}
        >
          <span className={classes.tile}>
            {active ? activeIcon : icon}
            {playing ? (
              <span className={classes.tilePlaying}>
                <Equalizer />
              </span>
            ) : null}
          </span>
          <span className={classes.label}>{label}</span>
          {count ? <span className={classes.count}>{count}</span> : null}
          {playing ? (
            <span className={classes.playing}>
              <Equalizer />
            </span>
          ) : null}
        </Link>
      </Tooltip>
    );
  },
);
