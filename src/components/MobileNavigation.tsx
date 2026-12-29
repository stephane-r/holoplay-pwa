import { Box, Divider, Space } from "@mantine/core";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import type { NavigationItem } from "../config/navigationItems";
import classes from "./MobileNavigation.module.css";
import { MobileNavbarLink } from "./NavbarLink";

interface MobileNavigationProps {
  // The items that didn't fit in the bottom bar (see
  // getMobileNavigationItems), so this varies with screen width.
  items: NavigationItem[];
  urlOverrides: Partial<Record<string, string>>;
  onClose: () => void;
}

export const MobileNavigation: FC<MobileNavigationProps> = memo(
  ({ items, urlOverrides, onClose }) => {
    const { t } = useTranslation();
    const primaryItems = items.filter((item) => item.section !== "secondary");
    const secondaryItems = items.filter((item) => item.section === "secondary");

    return (
      <Box className={classes.container} role="navigation">
        <Space h="xs" />
        {primaryItems.map((item) => (
          <MobileNavbarLink
            key={item.id}
            icon={item.icon}
            label={t(item.translationKey)}
            onClose={onClose}
            activePath={item.activePath}
            url={urlOverrides[item.id]}
          />
        ))}
        {/* On wide screens every primary item may fit in the bar */}
        {primaryItems.length > 0 ? (
          <>
            <Space h="xs" />
            <Divider />
            <Space h="xs" />
          </>
        ) : null}
        {secondaryItems.map((item) => (
          <MobileNavbarLink
            key={item.id}
            icon={item.icon}
            label={t(item.translationKey)}
            onClose={onClose}
            activePath={item.activePath}
            url={urlOverrides[item.id]}
          />
        ))}
        <Space h="xs" />
      </Box>
    );
  },
);
