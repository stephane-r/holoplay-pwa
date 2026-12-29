import { Button, Flex, Title, UnstyledButton } from "@mantine/core";
import { IconHistory, IconX } from "@tabler/icons-react";
import { useLiveQuery } from "dexie-react-hooks";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useSearchValues } from "../providers/Search";
import { database } from "../services/database";
import { notifyUndo } from "../utils/notifyUndo";
import { buildSearchUrl } from "../utils/routeParams";
import classes from "./RecentSearches.module.css";

const MAX_SEARCHES = 10;

export const RecentSearches = memo(() => {
  const searchValues = useSearchValues();
  const { t } = useTranslation();
  const searches =
    useLiveQuery(() => database.getSearchHistory(MAX_SEARCHES), []) ?? [];

  if (searches.length === 0) return null;

  const handleClear = async () => {
    const removed = await database.clearSearchHistory();
    notifyUndo({
      message: t("search.recent.cleared"),
      undoLabel: t("button.undo"),
      onUndo: () => database.restoreSearchHistory(removed),
    });
  };

  return (
    <section>
      <Flex align="center" justify="space-between" gap={12} mb="lg">
        <Title order={2}>{t("search.recent.title")}</Title>
        <Button variant="default" radius="xl" size="xs" onClick={handleClear}>
          {t("search.recent.clear")}
        </Button>
      </Flex>
      <div
        role="list"
        aria-label={t("search.recent.title")}
        className={classes.list}
      >
        {searches.map(({ ID, term }) => (
          <div key={ID} role="listitem" className={classes.item}>
            <UnstyledButton
              component={Link}
              to={buildSearchUrl({ ...searchValues, q: term })}
              className={classes.link}
              // Back to the top of the list.
              onClick={() => database.addSearchTerm(term)}
            >
              <IconHistory size={16} stroke={1.5} className={classes.icon} />
              <span className={classes.term}>{term}</span>
            </UnstyledButton>
            <UnstyledButton
              className={classes.remove}
              aria-label={t("search.recent.remove", { term })}
              onClick={() => database.removeSearchTerm(term)}
            >
              <IconX size={14} />
            </UnstyledButton>
          </div>
        ))}
      </div>
    </section>
  );
});
