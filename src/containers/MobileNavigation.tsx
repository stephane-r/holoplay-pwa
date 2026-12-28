import { Box, Drawer, Flex } from "@mantine/core";
import { useDisclosure, useViewportSize } from "@mantine/hooks";
import { IconDotsVertical } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { MobileNavigation } from "../components/MobileNavigation";
import { NavbarLink } from "../components/NavbarLink";
import {
  type NavigationItem,
  getMobileNavigationItems,
} from "../config/navigationItems";
import { MOBILE_NAV_ATTRIBUTE } from "../hooks/useBottomSheet";
import { useCloseOnBack } from "../hooks/useCloseOnBack";
import { useIsMobile } from "../hooks/useIsMobile";
import { useStableNavigate } from "../providers/Navigate";
import { useSearchUrl } from "../providers/Search";
import { useTrendingUrl } from "../providers/TrendingFilters";
import classes from "./MobileNavigation.module.css";

// Narrowest a bar slot may get while staying comfortable to tap (the
// icon button itself is 44px). The bar fits as many items as the screen
// width allows at this size, one slot being kept for "More".
const MIN_SLOT_WIDTH = 68;

export const MobileNavigationContainer = memo(() => {
  const isMobile = useIsMobile();
  const { t } = useTranslation();
  const navigate = useStableNavigate();
  const { width } = useViewportSize();
  // Same reasoning as the desktop Navigation: Search and Trending should
  // preserve the current query/filters instead of resetting them.
  const searchUrl = useSearchUrl();
  const trendingUrl = useTrendingUrl();
  const urlOverrides: Partial<Record<string, string>> = {
    search: searchUrl,
    trending: trendingUrl,
  };

  if (!isMobile) return null;

  // `width` is 0 on the very first render, before it's measured.
  const barSlots = width ? Math.floor(width / MIN_SLOT_WIDTH) - 1 : 4;
  const { bar, drawer } = getMobileNavigationItems(barSlots);

  return (
    <Box className={classes.container} {...{ [MOBILE_NAV_ATTRIBUTE]: true }}>
      <Flex h={60}>
        {bar.map((item) => (
          <NavbarLink
            key={item.id}
            label={t(item.translationKey)}
            icon={item.icon}
            activePath={item.activePath}
            onClick={
              urlOverrides[item.id]
                ? () => navigate(urlOverrides[item.id] as string)
                : undefined
            }
          />
        ))}
        <NavigationDrawer items={drawer} urlOverrides={urlOverrides} />
      </Flex>
    </Box>
  );
});

interface NavigationDrawerProps {
  items: NavigationItem[];
  urlOverrides: Partial<Record<string, string>>;
}

const NavigationDrawer = memo(
  ({ items, urlOverrides }: NavigationDrawerProps) => {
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
        <NavbarLink label="More" icon={IconDotsVertical} onClick={open} />
      </>
    );
  },
);
