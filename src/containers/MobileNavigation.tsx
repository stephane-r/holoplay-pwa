import { Box, Drawer } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconDots } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { MobileNavigation } from "../components/MobileNavigation";
import { MobileTab } from "../components/MobileTab";
import {
  type NavigationItem,
  getNavigationItemsForSurface,
} from "../config/navigationItems";
import { MOBILE_NAV_ATTRIBUTE } from "../hooks/useBottomSheet";
import { useCloseOnBack } from "../hooks/useCloseOnBack";
import { useIsMobile } from "../hooks/useIsMobile";
import { useSearchUrl } from "../providers/Search";
import { useTrendingUrl } from "../providers/TrendingFilters";
import classes from "./MobileNavigation.module.css";

const ITEMS = getNavigationItemsForSurface("mobile");
const BAR_ITEMS = ITEMS.filter((item) => item.inMobileBar);
const DRAWER_ITEMS = ITEMS.filter((item) => !item.inMobileBar);

export const MobileNavigationContainer = memo(() => {
  const isMobile = useIsMobile();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  // Same reasoning as the desktop Navigation: Search and Trending should
  // preserve the current query/filters instead of resetting them.
  const searchUrl = useSearchUrl();
  const trendingUrl = useTrendingUrl();
  const urlOverrides: Partial<Record<string, string>> = {
    search: searchUrl,
    trending: trendingUrl,
  };

  if (!isMobile) return null;

  return (
    <Box
      component="nav"
      aria-label="Mobile navigation"
      className={classes.container}
      {...{ [MOBILE_NAV_ATTRIBUTE]: true }}
    >
      {BAR_ITEMS.map((item) => (
        <MobileTab
          key={item.id}
          label={t(item.translationKey)}
          icon={item.icon}
          active={pathname === item.activePath}
          url={urlOverrides[item.id] ?? item.activePath}
        />
      ))}
      <NavigationDrawer
        items={DRAWER_ITEMS}
        urlOverrides={urlOverrides}
        active={DRAWER_ITEMS.some((item) => item.activePath === pathname)}
      />
    </Box>
  );
});

interface NavigationDrawerProps {
  items: NavigationItem[];
  urlOverrides: Partial<Record<string, string>>;
  // The current page is one of its items.
  active: boolean;
}

const NavigationDrawer = memo(
  ({ items, urlOverrides, active }: NavigationDrawerProps) => {
    const { t } = useTranslation();
    const [opened, { open, close }] = useDisclosure(false);
    useCloseOnBack(opened, close);

    return (
      <>
        <Drawer
          opened={opened}
          onClose={close}
          position="bottom"
          withCloseButton={false}
          overlayProps={{ opacity: 0.5, blur: 4 }}
          size="auto"
          padding={0}
        >
          <MobileNavigation
            items={items}
            urlOverrides={urlOverrides}
            onClose={close}
          />
        </Drawer>
        <MobileTab
          label={t("navigation.more")}
          icon={IconDots}
          active={active}
          onClick={open}
        />
      </>
    );
  },
);
