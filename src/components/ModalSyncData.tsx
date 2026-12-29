import { Text, TextInput } from "@mantine/core";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { useSyncData } from "../hooks/useSyncData";
import { Form } from "./Form";
import { Modal } from "./Modal";
import { ModalActions } from "./ModalActions";
import classes from "./ModalSyncData.module.css";

interface ModalSyncDataProps {
  opened: boolean;
  onClose: () => void;
}

export const ModalSyncData: FC<ModalSyncDataProps> = memo(
  ({ opened, onClose }) => {
    const { t } = useTranslation();
    const { code, isComplete, isLoading, handleChange, handleSubmit } =
      useSyncData(onClose);

    return (
      <Modal
        opened={opened}
        onClose={() => onClose()}
        centered
        size="lg"
        title={t("modal.sync.title")}
      >
        <Form onSubmit={() => handleSubmit()}>
          <Text mb="lg">{t("modal.sync.text")}</Text>
          <TextInput
            size="lg"
            my="xl"
            data-autofocus
            aria-label={t("modal.sync.code")}
            placeholder="XXXX-XXXX-XXXX"
            value={code}
            onChange={handleChange}
            classNames={{ root: classes.code, input: classes.input }}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
          <ModalActions
            onCancel={onClose}
            submitLabel={t("modal.sync.button.submit")}
            loading={isLoading}
            disabled={!isComplete}
          />
        </Form>
      </Modal>
    );
  },
);
