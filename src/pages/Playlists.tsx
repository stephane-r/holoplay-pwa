import { Menu, UnstyledButton } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import { IconChevronDown, IconPlaylist } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { CardList } from "../components/CardList";
import { EmptyState } from "../components/EmptyState";
import { ModalCreatePlaylist } from "../components/ModalCreatePlaylist";
import { PageHeader } from "../components/PageHeader";
import pillClasses from "../components/Pill.module.css";
import { usePlaylists } from "../providers/Playlist";
import { formatedCardPlaylist } from "../utils/formatData";
import {
  PLAYLIST_SORTS,
  type PlaylistSort,
  sortPlaylists,
} from "../utils/sortPlaylists";

export const PlaylistsPage = memo(() => {
  const { t, i18n } = useTranslation();
  const playlists = usePlaylists();
  const [sort, setSort] = useLocalStorage<PlaylistSort>({
    key: "playlists-sort",
    defaultValue: "recent",
    getInitialValueInEffect: false,
  });

  if (!playlists.length) {
    return (
      <div>
        <PageHeader title={t("page.playlists.title")} />
        <EmptyState
          testId="playlists-empty"
          icon={IconPlaylist}
          title={t("playlists.empty.alert.title")}
          message={t("playlists.empty.alert.message")}
          action={<ModalCreatePlaylist />}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={t("page.playlists.title")}>
        <SortMenu value={sort} onChange={setSort} />
        <ModalCreatePlaylist />
      </PageHeader>
      <CardList
        label="Playlists list"
        data={sortPlaylists(playlists, sort, i18n.language).map(
          formatedCardPlaylist,
        )}
      />
    </div>
  );
});

interface SortMenuProps {
  value: PlaylistSort;
  onChange: (value: PlaylistSort) => void;
}

const SortMenu = memo(({ value, onChange }: SortMenuProps) => {
  const { t } = useTranslation();

  return (
    <Menu width={200} position="bottom-end" shadow="md">
      <Menu.Target>
        <UnstyledButton
          className={pillClasses.pill}
          aria-label={`${t("playlists.sort.label")} : ${t(`playlists.sort.${value}`)}`}
        >
          {t(`playlists.sort.${value}`)}
          <IconChevronDown size={16} />
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t("playlists.sort.label")}</Menu.Label>
        <Menu.RadioGroup
          value={value}
          onChange={(selected) => onChange(selected as PlaylistSort)}
        >
          {PLAYLIST_SORTS.map((option) => (
            <Menu.RadioItem key={option} value={option} closeMenuOnClick>
              {t(`playlists.sort.${option}`)}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
});
