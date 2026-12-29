import { memo } from "react";
import { useTranslation } from "react-i18next";

import { FavoritePlaylist } from "../components/FavoritePlaylist";
import { PageHeader } from "../components/PageHeader";
import { PlayAllButtons } from "../components/PlayAllButtons";
import { useFavorite } from "../providers/Favorite";
import type { Video } from "../types/interfaces/Video";
import { isPlainVideo } from "../utils/card";

export const FavoritesPage = memo(() => {
  const { t } = useTranslation();
  const videos = useFavorite().cards.filter(isPlainVideo);

  return (
    <div>
      <PageHeader title={t("page.favorites.title")}>
        {videos.length ? (
          <PlayAllButtons videos={videos as unknown as Video[]} />
        ) : null}
      </PageHeader>
      <FavoritePlaylist />
    </div>
  );
});
