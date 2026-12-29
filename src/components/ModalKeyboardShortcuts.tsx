import { Kbd } from "@mantine/core";
import { useOs } from "@mantine/hooks";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { SHORTCUT_SEEK_SECONDS } from "../hooks/usePlaybackShortcuts";
import { Modal } from "./Modal";
import classes from "./ModalKeyboardShortcuts.module.css";

interface ModalKeyboardShortcutsProps {
  opened: boolean;
  onClose: () => void;
}

export const ModalKeyboardShortcuts: FC<ModalKeyboardShortcutsProps> = memo(
  ({ opened, onClose }) => {
    const { t } = useTranslation();
    const isMac = useOs() === "macos";
    const seconds = SHORTCUT_SEEK_SECONDS;

    const shortcuts: { label: string; keys: string[] }[] = [
      { label: t("shortcuts.toggle"), keys: [t("shortcuts.key.space")] },
      { label: t("player.skip.backward", { seconds }), keys: ["←"] },
      { label: t("player.skip.forward", { seconds }), keys: ["→"] },
      {
        label: t("player.previous.video"),
        keys: [t("shortcuts.key.shift"), "←"],
      },
      { label: t("player.next.video"), keys: [t("shortcuts.key.shift"), "→"] },
      { label: t("shortcuts.mute"), keys: ["M"] },
      { label: t("shortcuts.search"), keys: [isMac ? "⌘" : "Ctrl", "K"] },
      { label: t("shortcuts.help"), keys: ["?"] },
    ];

    return (
      <Modal
        opened={opened}
        onClose={onClose}
        centered
        size="md"
        title={t("shortcuts.title")}
      >
        <dl className={classes.list}>
          {shortcuts.map(({ label, keys }) => (
            <div key={label} className={classes.row}>
              <dt>{label}</dt>
              <dd className={classes.keys}>
                {keys.map((key) => (
                  <Kbd key={key} size="sm">
                    {key}
                  </Kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </Modal>
    );
  },
);
