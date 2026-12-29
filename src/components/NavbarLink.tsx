import { NavLink } from "@mantine/core";
import { type ComponentType, memo } from "react";
import { useLocation } from "react-router-dom";

import { useStableNavigate } from "../providers/Navigate";

export type RoutePath =
  | "/"
  | "/search"
  | "/favorites"
  | "/trending"
  | "/most-popular"
  | "/playlists"
  | "/history"
  | "/about"
  | "/settings";

interface MobileNavbarLinkProps {
  icon: ComponentType<{ stroke?: number }>;
  label: string;
  activePath: RoutePath;
  onClose: () => void;
  // Where clicking actually navigates to, if different from `activePath`
  // (e.g. a search/trending URL that carries the current query/filters).
  // `activePath` still alone decides the active-highlight match.
  url?: string;
}

export const MobileNavbarLink = memo(
  ({ icon: Icon, label, activePath, onClose, url }: MobileNavbarLinkProps) => {
    const navigate = useStableNavigate();
    const { pathname } = useLocation();

    const handleClick = () => {
      navigate(url ?? activePath);
      onClose();
    };

    return (
      <NavLink
        leftSection={<Icon />}
        label={label}
        onClick={handleClick}
        active={pathname === activePath}
      />
    );
  },
);
