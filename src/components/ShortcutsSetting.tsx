import { Button } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useIsDesktop } from "../hooks/useIsMobile";
import { ModalKeyboardShortcuts } from "./ModalKeyboardShortcuts";
import { SettingsRow } from "./SettingsRow";

export const ShortcutsSetting = memo(() => {
  const isDesktop = useIsDesktop();
  const [opened, { open, close }] = useDisclosure(false);
  const { t } = useTranslation();

  if (!isDesktop) return null;

  return (
    <>
      <SettingsRow
        title={t("shortcuts.title")}
        description={t("settings.shortcuts.description")}
        control={
          <Button variant="default" radius="xl" onClick={open}>
            {t("settings.shortcuts.button")}
          </Button>
        }
      />
      <ModalKeyboardShortcuts opened={opened} onClose={close} />
    </>
  );
});
