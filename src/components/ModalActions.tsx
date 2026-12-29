import { Button, Flex } from "@mantine/core";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

interface ModalActionsProps {
  onCancel: () => void;
  submitLabel: string;
  // Without it, the button submits the form it's in.
  onSubmit?: () => void;
  danger?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

export const ModalActions: FC<ModalActionsProps> = memo(
  ({ onCancel, submitLabel, onSubmit, danger, disabled, loading }) => {
    const { t } = useTranslation();

    return (
      <Flex gap={8} justify="flex-end" wrap="wrap" mt="xl">
        <Button variant="default" radius="xl" onClick={onCancel}>
          {t("button.cancel")}
        </Button>
        <Button
          type={onSubmit ? "button" : "submit"}
          radius="xl"
          color={danger ? "red" : undefined}
          disabled={disabled}
          loading={loading}
          onClick={onSubmit}
        >
          {submitLabel}
        </Button>
      </Flex>
    );
  },
);
