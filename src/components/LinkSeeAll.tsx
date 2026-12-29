import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import classes from "./LinkSeeAll.module.css";

export type SeeAllPath =
  "/trending" | "/most-popular" | "/genres" | "/history" | "/favorites";

interface LinkSeeAllProps {
  to: SeeAllPath;
}

export const LinkSeeAll: FC<LinkSeeAllProps> = memo(({ to }) => {
  const { t } = useTranslation();

  return (
    <Link to={to} className={classes.link}>
      {t("button.see-all")}
    </Link>
  );
});
