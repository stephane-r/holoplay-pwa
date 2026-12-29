import {
  Alert,
  Box,
  Button,
  Flex,
  Group,
  LoadingOverlay,
  Text,
  useMantineColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import "@mantine/dropzone/styles.css";
import {
  IconFileBarcode,
  IconFileX,
  IconInfoCircle,
  IconUpload,
} from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useImportPlaylistsFile } from "../hooks/useImportPlaylistsFile";
import { useImportSelectedPlaylists } from "../hooks/useImportSelectedPlaylists";
import { type LibraryPayload, getLibraryTitles } from "../utils/libraryPayload";
import { Modal } from "./Modal";
import { SettingsRow } from "./SettingsRow";
import { TransferList } from "./TransferList";

export const ImportData = memo(() => {
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.data.import",
  });
  const [opened, setOpened] = useState(false);
  const close = () => setOpened(false);

  return (
    <>
      <SettingsRow
        title={t("title")}
        description={t("description")}
        control={
          <Button variant="default" radius="xl" onClick={() => setOpened(true)}>
            {t("button")}
          </Button>
        }
      />
      <Modal
        opened={opened}
        onClose={close}
        centered
        size="xl"
        title={t("title")}
      >
        <ImportFile onImported={close} />
      </Modal>
    </>
  );
});

const ImportFile: FC<{ onImported: () => void }> = memo(({ onImported }) => {
  const theme = useMantineTheme();
  const { colorScheme } = useMantineColorScheme();
  const { library, handleDrop, handleReject } = useImportPlaylistsFile();
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.data.import",
  });

  return (
    <Box>
      <AlertImportInfos />
      {library ? (
        <TransferListContainer library={library} onImported={onImported} />
      ) : (
        <Dropzone
          onDrop={handleDrop}
          onReject={handleReject}
          maxSize={10 * 1024 ** 2}
          // `.json` files are reported as application/octet-stream (or with
          // no type at all) by some Android file pickers.
          accept={{
            "application/json": [".json"],
            "application/octet-stream": [".json"],
            "text/plain": [".json"],
          }}
        >
          <Group
            style={{
              minHeight: 220,
              pointerEvents: "none",
              justifyContent: "center",
            }}
          >
            <Dropzone.Accept>
              <IconUpload
                size="3.2rem"
                stroke={1.5}
                color={
                  theme.colors[theme.primaryColor][
                    colorScheme === "dark" ? 4 : 6
                  ]
                }
              />
            </Dropzone.Accept>
            <Dropzone.Reject>
              <IconFileX
                size="3.2rem"
                stroke={1.5}
                color={theme.colors.red[colorScheme === "dark" ? 4 : 6]}
              />
            </Dropzone.Reject>
            <Dropzone.Idle>
              <IconFileBarcode size="3.2rem" stroke={1.5} />
            </Dropzone.Idle>
            <div>
              <Text size="xl" inline>
                {t("text")}
              </Text>
            </div>
          </Group>
        </Dropzone>
      )}
    </Box>
  );
});

const AlertImportInfos = memo(() => {
  const { t } = useTranslation();

  return (
    <Alert title={t("settings.data.import.alert.title")} mb="lg">
      <Flex gap="xs">
        <IconInfoCircle />
        <Text size="md">{t("settings.data.import.alert")}</Text>
      </Flex>
    </Alert>
  );
});

interface TransferListContainerProps {
  library: LibraryPayload;
  onImported(): void;
}

const TransferListContainer: FC<TransferListContainerProps> = memo(
  ({ library, onImported }) => {
    const { loading, importSelected } = useImportSelectedPlaylists(
      library,
      onImported,
    );
    const { t } = useTranslation("translation", {
      keyPrefix: "settings.data.import",
    });

    return (
      <Box mt="lg" pos="relative">
        <LoadingOverlay visible={loading} />
        <TransferList
          data={getLibraryTitles(library)}
          handleSubmit={importSelected}
          buttonSubmitLabel={t("button.submit")}
          leftLabel={t("left")}
          rightLabel={t("right")}
        />
      </Box>
    );
  },
);
