import { Alert, Text } from "@mantine/core";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "react-query";

import { getPopuplars } from "../services/popular";
import { CardList } from "./CardList";
import { HorizontalGridList } from "./HorizontalGridList";

interface PopularProps {
  horizontal?: boolean;
}

export const Popular: FC<PopularProps> = memo(({ horizontal }) => {
  const query = useQuery("most-popular", () => getPopuplars());
  const { t } = useTranslation();

  // Error first: a failed query has no data, so checking `!query.data`
  // first left the "Loading..." text up forever.
  if (query.error) {
    return <Text>{t("error")}</Text>;
  }

  if (!query.data) {
    return <Text>{t("loading")}</Text>;
  }

  if (horizontal) {
    if (!query.data.length) {
      return (
        <Alert title={t("recently.play.alert.title")}>
          <Text>{t("recently.play.alert.message")}</Text>
        </Alert>
      );
    }
    return (
      <HorizontalGridList data={query.data.slice(0, 10)} label="Most Popular" />
    );
  }

  return <CardList data={query.data} />;
});
