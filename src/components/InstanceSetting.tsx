import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal as MModal,
  Menu,
  Radio,
  Text,
} from "@mantine/core";
import {
  IconDots,
  IconPlus,
  IconStar,
  IconStarOff,
  IconTrash,
} from "@tabler/icons-react";
import { type FC, memo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useSettings } from "../providers/Settings";
import { database } from "../services/database";
import type { Instance } from "../types/interfaces/Instance";
import classes from "./InstanceSetting.module.css";
import { Modal } from "./Modal";
import { ModalAddCustomInstance } from "./ModalAddCustomInstance";
import { ModalDeleteCustomInstance } from "./ModalDeleteCustomInstance";
import { SettingsRow } from "./SettingsRow";

type OpenedModal = "list" | "add" | "delete";

export const InstanceSetting = memo(() => {
  const { currentInstance, customInstances, instances } = useSettings();
  const { t } = useTranslation();
  const [opened, setOpened] = useState<OpenedModal | null>(null);
  const [toDelete, setToDelete] = useState<Instance | null>(null);

  const backToList = () => setOpened("list");

  return (
    <>
      <SettingsRow
        title={t("settings.instance.title")}
        description={
          currentInstance
            ? `${currentInstance.flag ?? ""} ${currentInstance.domain}`.trim()
            : t("settings.instance.none")
        }
        control={
          <Button variant="default" radius="xl" onClick={backToList}>
            {t("settings.instance.change")}
          </Button>
        }
      />
      {/* The other two open above the list, which stays underneath. */}
      <MModal.Stack>
        <Modal
          stackId="list"
          opened={opened !== null}
          onClose={() => setOpened(null)}
          centered
          size="lg"
          title={t("settings.instance.title")}
        >
          <Text size="sm" c="dimmed" mb="md">
            {t("settings.instance.description")}
          </Text>
          <div
            role="list"
            aria-label="Invidious instances list"
            className={classes.list}
          >
            {(customInstances ?? []).map((instance) => (
              <InstanceItem
                key={`custom-${instance.domain}`}
                instance={instance}
                onDelete={() => {
                  setToDelete(instance);
                  setOpened("delete");
                }}
              />
            ))}
            {instances.map((instance) => (
              <InstanceItem key={instance.domain} instance={instance} />
            ))}
          </div>
          <Button
            mt="md"
            variant="default"
            radius="xl"
            leftSection={<IconPlus size={16} />}
            onClick={() => setOpened("add")}
          >
            {t("settings.instance.add")}
          </Button>
        </Modal>
        <ModalAddCustomInstance
          stackId="add"
          opened={opened === "add"}
          onClose={backToList}
        />
        <ModalDeleteCustomInstance
          stackId="delete"
          opened={opened === "delete"}
          onClose={backToList}
          instance={toDelete}
        />
      </MModal.Stack>
    </>
  );
});

interface InstanceItemProps {
  instance: Instance;
  // Only for the instances added by the user.
  onDelete?: () => void;
}

const InstanceItem: FC<InstanceItemProps> = memo(({ instance, onDelete }) => {
  const { currentInstance, defaultInstance } = useSettings();
  const { t } = useTranslation();
  const isCurrent = currentInstance?.domain === instance.domain;
  const isDefault = defaultInstance?.domain === instance.domain;

  return (
    <div
      role="listitem"
      aria-label={instance.domain}
      aria-current={isCurrent}
      className={classes.item}
    >
      <Radio
        name="instance"
        checked={isCurrent}
        onChange={() => database.updateSettings({ currentInstance: instance })}
        className={classes.radio}
        classNames={{ body: classes.radioBody, labelWrapper: classes.label }}
        label={
          <Group gap={8}>
            <span className={classes.domain}>
              {instance.flag} {instance.domain}
            </span>
            {isDefault ? (
              <Badge size="sm" variant="light">
                {t("settings.instance.default")}
              </Badge>
            ) : null}
            {onDelete ? (
              <Badge size="sm" variant="light" color="gray">
                {t("settings.instance.custom")}
              </Badge>
            ) : null}
          </Group>
        }
      />
      <Menu shadow="md" width={260} position="bottom-end">
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            radius="xl"
            size={36}
            aria-label={`${t("menu.video.open")} ${instance.domain}`}
          >
            <IconDots size={18} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            leftSection={
              isDefault ? <IconStarOff size={16} /> : <IconStar size={16} />
            }
            onClick={() =>
              database.updateSettings({
                defaultInstance: isDefault ? null : instance,
              })
            }
          >
            {t(
              isDefault
                ? "settings.instance.default.remove"
                : "modal.instance.add.default",
            )}
          </Menu.Item>
          {onDelete ? (
            <Menu.Item
              color="red"
              leftSection={<IconTrash size={16} />}
              // One in use has to be replaced first.
              disabled={isCurrent || isDefault}
              onClick={onDelete}
            >
              {t("delete")}
            </Menu.Item>
          ) : null}
        </Menu.Dropdown>
      </Menu>
    </div>
  );
});
