import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useFavorite } from "../providers/Favorite";
import { DashboardSection } from "./DashboardSection";
import { HorizontalGridList } from "./HorizontalGridList";

export const RecentFavorites = memo(() => {
  const cards = useFavorite().cards;
  const { t } = useTranslation();

  if (!cards.length) return null;

  return (
    <DashboardSection title={t("recente.favorites.title")} seeAll="/favorites">
      <HorizontalGridList data={cards.slice(0, 10)} label="Recent favorites" />
    </DashboardSection>
  );
});
