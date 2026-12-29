import { Tooltip } from "@mantine/core";
import { type FC, type ReactNode, memo } from "react";
import { Link, useLocation } from "react-router-dom";

import classes from "./SidebarLink.module.css";

interface SidebarLinkProps {
  icon: ReactNode;
  label: string;
  // Decides whether the link is the current page.
  path: string;
  // Where it leads, if different from `path` (e.g. a search URL that carries
  // the current query).
  url?: string;
  // Icon only, with its name in a tooltip.
  collapsed: boolean;
}

export const SidebarLink: FC<SidebarLinkProps> = memo(
  ({ icon, label, path, url, collapsed }) => {
    const { pathname } = useLocation();

    return (
      <Tooltip label={label} position="right" disabled={!collapsed}>
        <Link
          to={url ?? path}
          className={classes.link}
          data-collapsed={collapsed}
          aria-label={label}
          aria-current={pathname === path ? "page" : undefined}
        >
          <span className={classes.icon}>{icon}</span>
          <span className={classes.label}>{label}</span>
        </Link>
      </Tooltip>
    );
  },
);
