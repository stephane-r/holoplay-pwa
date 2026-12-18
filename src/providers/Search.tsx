import {
  type FC,
  type PropsWithChildren,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useLocation } from "react-router-dom";

import type { Search } from "../types/interfaces/Search";
import {
  DEFAULT_SEARCH,
  buildSearchUrl,
  parseSearchParams,
} from "../utils/routeParams";
import { useStableNavigate } from "./Navigate";

const SearchValueContext = createContext<Search>(DEFAULT_SEARCH);

// On /search the URL is the state, so back/forward, reloads and shared
// links all show the right results. Elsewhere, the last search is kept so
// the search bar and the navigation link still point back to it.
export const SearchProvider: FC<PropsWithChildren> = ({ children }) => {
  const { pathname, search } = useLocation();
  const onSearchPage = pathname === "/search";
  const urlSearch = useMemo(
    () => (onSearchPage ? parseSearchParams(search) : null),
    [onSearchPage, search],
  );

  const [lastSearch, setLastSearch] = useState<Search>(
    () => urlSearch ?? DEFAULT_SEARCH,
  );
  if (urlSearch && urlSearch !== lastSearch) {
    setLastSearch(urlSearch);
  }

  return (
    <SearchValueContext.Provider value={urlSearch ?? lastSearch}>
      {children}
    </SearchValueContext.Provider>
  );
};

export const useSearchValues = () => useContext(SearchValueContext);

export const useSetSearchValues = () => {
  const navigate = useStableNavigate();
  return useCallback(
    (values: Search) => navigate(buildSearchUrl(values)),
    [navigate],
  );
};

export const useSearchUrl = () => buildSearchUrl(useSearchValues());
