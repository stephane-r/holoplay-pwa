import { Stack, Title } from "@mantine/core";
import { IconHistory } from "@tabler/icons-react";
import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useHistory } from "../providers/History";
import {
  formatHistoryMonth,
  groupHistory,
  uniqueVideos,
} from "../utils/history";
import { CardList } from "./CardList";
import { ButtonExploreGenres, EmptyState } from "./EmptyState";
import classes from "./HistoryList.module.css";

export const HistoryList = memo(() => {
  const history = useHistory();
  const { t, i18n } = useTranslation();
  const groups = useMemo(() => groupHistory(history), [history]);
  // Playing goes on from one group to the next. Without duplicates: the
  // queue finds its place by video id, and would loop between two plays.
  const queue = useMemo(() => uniqueVideos(history), [history]);

  if (!history.length) {
    return <Empty />;
  }

  return (
    <Stack gap="lg">
      {groups.map(({ id, videos }) => {
        const title =
          formatHistoryMonth(id, i18n.language) ?? t(`history.group.${id}`);

        return (
          <section key={id}>
            <Title order={2} size="h3" mb="md" className={classes.title}>
              {title}
            </Title>
            <CardList label={title} data={videos} queue={queue} />
          </section>
        );
      })}
    </Stack>
  );
});

const Empty = memo(() => {
  const { t } = useTranslation();

  return (
    <EmptyState
      icon={IconHistory}
      title={t("history.empty.title")}
      message={t("history.empty.message")}
      action={<ButtonExploreGenres />}
    />
  );
});
