import { Stack, Text, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { GenreFamilySection } from "../components/Genre";
import { PageHeader } from "../components/PageHeader";
import { useGenreLabel } from "../hooks/useGenreLabel";
import { filterGenreFamilies } from "../utils/genres";

export const GenresPage = memo(() => {
  const { t } = useTranslation();
  const getLabel = useGenreLabel();
  const [query, setQuery] = useState("");
  const families = useMemo(
    () => filterGenreFamilies(query, getLabel),
    [query, getLabel],
  );

  return (
    <div>
      <PageHeader title={t("genre.title")} canGoBack />
      <TextInput
        type="search"
        aria-label={t("genre.filter.label")}
        placeholder={t("genre.filter.placeholder")}
        leftSection={<IconSearch size={18} />}
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        size="md"
        radius="md"
        maw={420}
        mb="xl"
      />
      <Stack gap={30}>
        {families.map((family) => (
          <GenreFamilySection key={family.id} family={family} />
        ))}
      </Stack>
      <Text role="status" c="dimmed">
        {families.length === 0 ? t("genre.filter.empty") : null}
      </Text>
    </div>
  );
});
