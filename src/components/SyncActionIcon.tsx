import { ActionIcon } from "@mantine/core";
import { IconCloudDownload } from "@tabler/icons-react";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { ModalSyncData } from "./ModalSyncData";

export const SyncActionIcon = memo(() => {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);

  const handleClose = () => {
    setOpened((state) => !state);
  };

  return (
    <>
      <ActionIcon
        onClick={handleClose}
        radius="xl"
        variant="subtle"
        color="gray"
        size={40}
        title={t("navigation.sync")}
        aria-label={t("navigation.sync")}
      >
        <IconCloudDownload size={20} stroke={1.5} />
      </ActionIcon>
      <ModalSyncData opened={opened} onClose={handleClose} />
    </>
  );
});
