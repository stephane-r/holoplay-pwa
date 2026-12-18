import { Badge, Checkbox, Flex, Switch, Table, Text } from "@mantine/core";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useSettings } from "../providers/Settings";
import { database } from "../services/database";
import type { Instance } from "../types/interfaces/Instance";
import { ModalAddCustomInstance } from "./ModalAddCustomInstance";
import { ModalDeleteCustomInstance } from "./ModalDeleteCustomInstance";

export const SelectInvidiousInstance = memo(() => {
  const settings = useSettings();
  const { t } = useTranslation("translation", {
    keyPrefix: "settings.general",
  });

  const hasCustomInstances =
    settings.customInstances && settings.customInstances.length > 0;

  return (
    <Table role="list" aria-label="Invidious instances list" highlightOnHover>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>
            <Flex align="center">
              {t("invidious.domain")}
              <ModalAddCustomInstance />
            </Flex>
          </Table.Th>
          <Table.Th style={{ width: 130 }}>{t("invidious.type")}</Table.Th>
          <Table.Th style={{ width: 130 }}>{t("invidious.actions")}</Table.Th>
          <Table.Th style={{ width: 130 }}></Table.Th>
          {hasCustomInstances ? (
            <Table.Th style={{ width: 130 }}></Table.Th>
          ) : null}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {!hasCustomInstances && settings.instances.length === 0 ? (
          <Table.Tr>
            <Table.Td colSpan={4}>
              <Text size="sm" c="dimmed" py="sm">
                {t("invidious.empty")}
              </Text>
            </Table.Td>
          </Table.Tr>
        ) : null}
        {hasCustomInstances
          ? settings.customInstances.map((instance) => (
              <TableRow key={instance.domain} instance={instance} custom />
            ))
          : null}
        {settings.instances.map((instance) => (
          <TableRow
            key={instance.domain}
            instance={instance}
            lastCell={hasCustomInstances}
          />
        ))}
      </Table.Tbody>
    </Table>
  );
});

const TableRow = memo(
  ({
    instance,
    custom,
    lastCell,
  }: {
    instance: Instance;
    custom?: boolean;
    lastCell?: boolean;
  }) => {
    const settings = useSettings();
    const { t } = useTranslation("translation", {
      keyPrefix: "settings.general",
    });

    const isCurrent = settings.currentInstance?.domain === instance.domain;
    const isDefault = settings.defaultInstance?.domain === instance.domain;

    const handleInstanceChange = async (
      key: "currentInstance" | "defaultInstance",
      value: Instance | null,
    ) => {
      await database.updateSettings({ [key]: value });
    };

    return (
      <Table.Tr
        role="listitem"
        aria-label={instance.domain}
        aria-current={isCurrent}
      >
        <Table.Td>
          {instance.flag} {instance.domain}
          {isCurrent ? (
            <Badge size="xs" ml="xs" color="lime">
              {t("invidious.current")}
            </Badge>
          ) : null}
          {isDefault ? (
            <Badge size="xs" ml="xs">
              {t("invidious.default")}
            </Badge>
          ) : null}
          {custom ? (
            <Badge size="xs" ml="xs" color="grape">
              {t("invidious.custom")}
            </Badge>
          ) : null}
        </Table.Td>
        <Table.Td>{instance.type}</Table.Td>
        <Table.Td data-testid="use">
          <Switch
            checked={isCurrent}
            aria-label={t("invidious.use")}
            label={t("invidious.use")}
            onChange={() => handleInstanceChange("currentInstance", instance)}
          />
        </Table.Td>
        <Table.Td>
          <Checkbox
            checked={isDefault}
            label={t("invidious.default")}
            onChange={() =>
              handleInstanceChange(
                "defaultInstance",
                isDefault ? null : instance,
              )
            }
          />
        </Table.Td>
        {lastCell || custom ? (
          <Table.Td>
            {custom ? (
              <ModalDeleteCustomInstance
                disabled={isCurrent || isDefault}
                instance={instance}
              />
            ) : null}
          </Table.Td>
        ) : null}
      </Table.Tr>
    );
  },
);
