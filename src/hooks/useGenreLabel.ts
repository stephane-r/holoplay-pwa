import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { getGenreDisplayName } from "../utils/genres";

export const useGenreLabel = () => {
  const { t } = useTranslation();

  return useCallback(
    (name: string): string =>
      t(`genre.label.${name}`, { defaultValue: getGenreDisplayName(name) }),
    [t],
  );
};
