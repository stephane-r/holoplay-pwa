import { Button, Flex, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";

interface NotifyUndoOptions {
  message: string;
  undoLabel: string;
  onUndo: () => void;
}

// For actions done right away, without asking first. Stays longer than other
// notifications: it's the only way back.
export const notifyUndo = ({
  message,
  undoLabel,
  onUndo,
}: NotifyUndoOptions) => {
  const id = notifications.show({
    autoClose: 8000,
    message: (
      <Flex align="center" justify="space-between" gap="sm">
        <Text span size="sm" lineClamp={2}>
          {message}
        </Text>
        <Button
          variant="default"
          size="xs"
          radius="xl"
          flex="none"
          onClick={() => {
            notifications.hide(id);
            onUndo();
          }}
        >
          {undoLabel}
        </Button>
      </Flex>
    ),
  });
};
