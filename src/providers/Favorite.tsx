import { useLiveQuery } from "dexie-react-hooks";
import {
  type FC,
  type PropsWithChildren,
  createContext,
  useContext,
  useMemo,
} from "react";

import { database } from "../services/database";
import type { Card } from "../types/interfaces/Card";
import { getFavoriteKey } from "../utils/libraryPayload";

interface Favorites {
  // Newest first.
  cards: Card[];
}

const FavoriteContext = createContext<Favorites>({ cards: [] });
const FavoriteIdsContext = createContext<Set<string>>(new Set());

export const FavoriteProvider: FC<PropsWithChildren> = ({ children }) => {
  const cards = useLiveQuery(() => database.getFavorites(), []);

  const favorite = useMemo(() => ({ cards: cards ?? [] }), [cards]);

  // Computed once per favorites change here, instead of every ButtonFavorite
  // instance re-scanning the whole list on every render.
  const favoriteIds = useMemo(
    () => new Set(favorite.cards.map(getFavoriteKey)),
    [favorite.cards],
  );

  return (
    <FavoriteContext.Provider value={favorite}>
      <FavoriteIdsContext.Provider value={favoriteIds}>
        {children}
      </FavoriteIdsContext.Provider>
    </FavoriteContext.Provider>
  );
};

export const useFavorite = () => useContext(FavoriteContext);

export const useIsFavorite = (card: Card | null | undefined) => {
  const favoriteIds = useContext(FavoriteIdsContext);
  return card ? favoriteIds.has(getFavoriteKey(card)) : false;
};
