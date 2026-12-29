import { Box, Flex } from "@mantine/core";
import { IconPlaylist } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { CardList } from "../components/CardList";
import { EmptyState } from "../components/EmptyState";
import { ModalCreatePlaylist } from "../components/ModalCreatePlaylist";
import { PageHeader } from "../components/PageHeader";
import { usePlaylists } from "../providers/Playlist";
import { formatedCardPlaylist } from "../utils/formatData";

export const PlaylistsPage = memo(() => {
  const { t } = useTranslation();

  return (
    <div>
      <Flex gap={20} align="center">
        <Box mb="xl">
          <ModalCreatePlaylist />
        </Box>
        <PageHeader title={t("page.playlists.title")} />
      </Flex>
      <PlaylistListContainer />
    </div>
  );
});

const PlaylistListContainer = memo(() => {
  const playlists = usePlaylists();
  const { t } = useTranslation();

  if (!playlists.length) {
    return (
      <EmptyState
        testId="playlists-empty"
        icon={IconPlaylist}
        title={t("playlists.empty.alert.title")}
        message={t("playlists.empty.alert.message")}
        action={<ModalCreatePlaylist trigger="button" />}
      />
    );
  }

  return (
    <CardList
      label="Playlists list"
      data={playlists.map(formatedCardPlaylist)}
    />
  );
});
