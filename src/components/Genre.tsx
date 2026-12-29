import { Box, Flex, Space, Title, UnstyledButton } from "@mantine/core";
import { type FC, type PropsWithChildren, memo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useGenreLabel } from "../hooks/useGenreLabel";
import { useSearchValues } from "../providers/Search";
import {
  type GenreFamily,
  dashboardMoods,
  featuredGenres,
} from "../utils/genres";
import { buildSearchUrl } from "../utils/routeParams";
import classes from "./Genre.module.css";
import { GenreMotif } from "./GenreMotif";
import { LinkSeeAll } from "./LinkSeeAll";

interface GenreLinkProps {
  name: string;
  className: string;
  color?: string;
}

const GenreLink: FC<PropsWithChildren<GenreLinkProps>> = ({
  name,
  className,
  color,
  children,
}) => {
  const searchValues = useSearchValues();

  return (
    <UnstyledButton
      component={Link}
      to={buildSearchUrl({ ...searchValues, q: name })}
      className={className}
      style={{ backgroundColor: color }}
    >
      {children}
    </UnstyledButton>
  );
};

export const MoodList = memo(() => {
  const { t } = useTranslation();
  const getLabel = useGenreLabel();

  return (
    <>
      <Title order={2}>{t("genre.moods.title")}</Title>
      <Space h="lg" />
      <div
        role="list"
        aria-label={t("genre.moods.title")}
        className={classes.moods}
      >
        {dashboardMoods.map((name) => (
          <Box key={name} role="listitem" className={classes.moodItem}>
            <GenreLink name={name} className={classes.mood}>
              {getLabel(name)}
            </GenreLink>
          </Box>
        ))}
      </div>
    </>
  );
});

export const FeaturedGenreList = memo(() => {
  const { t } = useTranslation();
  const getLabel = useGenreLabel();

  return (
    <>
      <Flex align="baseline" gap={12}>
        <Title order={2}>{t("genre.genres.title")}</Title>
        <LinkSeeAll to="/genres" />
      </Flex>
      <Space h="lg" />
      <div
        role="list"
        aria-label={t("genre.genres.title")}
        className={classes.tiles}
      >
        {featuredGenres.map(({ name, color, motif }) => (
          <Box key={name} role="listitem" className={classes.tileItem}>
            <GenreLink name={name} color={color} className={classes.tile}>
              <GenreMotif name={motif} className={classes.motif} />
              <span className={classes.tileLabel}>{getLabel(name)}</span>
            </GenreLink>
          </Box>
        ))}
      </div>
    </>
  );
});

export const GenreFamilySection = memo(
  ({ family }: { family: GenreFamily }) => {
    const { t } = useTranslation();
    const getLabel = useGenreLabel();
    const title = t(`genre.family.${family.id}`);

    return (
      <section>
        <Title order={2} size="h3" mb="sm">
          {title}
        </Title>
        <div role="list" aria-label={title} className={classes.chips}>
          {family.genres.map((name) => (
            <Box key={name} role="listitem">
              <GenreLink
                name={name}
                color={family.color}
                className={classes.chip}
              >
                {getLabel(name)}
              </GenreLink>
            </Box>
          ))}
        </div>
      </section>
    );
  },
);
