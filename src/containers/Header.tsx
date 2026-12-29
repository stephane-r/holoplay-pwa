import { memo } from "react";
import { useLocation } from "react-router-dom";

import { Header } from "../components/Header";
import type { RoutePath } from "../components/NavbarLink";
import { useIsMobile } from "../hooks/useIsMobile";

// On mobile, the search bar only takes up room where it's useful; elsewhere,
// the bottom bar leads to the search page.
const MOBILE_PATHS: RoutePath[] = ["/", "/search"];

export const HeaderContainer = memo(() => {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();

  if (isMobile && !(MOBILE_PATHS as string[]).includes(pathname)) return null;

  return <Header />;
});
