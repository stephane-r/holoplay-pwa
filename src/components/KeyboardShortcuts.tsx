import { useDisclosure } from "@mantine/hooks";
import { memo } from "react";

import { usePlaybackShortcuts } from "../hooks/usePlaybackShortcuts";
import { ModalKeyboardShortcuts } from "./ModalKeyboardShortcuts";

export const KeyboardShortcuts = memo(() => {
  const [opened, { open, close }] = useDisclosure(false);
  usePlaybackShortcuts(open);

  return <ModalKeyboardShortcuts opened={opened} onClose={close} />;
});
