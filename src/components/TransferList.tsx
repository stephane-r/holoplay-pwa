import {
  ActionIcon,
  Button,
  Checkbox,
  Combobox,
  Flex,
  Group,
  Text,
  TextInput,
  useCombobox,
} from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import { type ChangeEvent, type FC, memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import classes from "./TransferList.module.css";

interface TransferListProps {
  data: string[];
  handleSubmit: (data: string[]) => void;
  buttonSubmitLabel: string;
  leftLabel: string;
  rightLabel: string;
}

export const TransferList: FC<TransferListProps> = memo(
  ({
    data: userData,
    handleSubmit,
    buttonSubmitLabel,
    leftLabel,
    rightLabel,
  }) => {
    // Only the selection is state; both columns are derived from `userData`
    // on every render. Copying `userData` into state once on mount left the
    // list empty whenever it arrived after the first render (the export
    // list comes from an async IndexedDB query), and stale afterwards.
    const [selected, setSelected] = useState<string[]>([]);
    const { t } = useTranslation();

    const data = useMemo(
      () => [
        userData.filter((item) => !selected.includes(item)),
        selected.filter((item) => userData.includes(item)),
      ],
      [userData, selected],
    );

    const handleTransfer = (transferFrom: number, options: string[]) => {
      setSelected((current) =>
        transferFrom === 0
          ? [...current, ...options.filter((item) => !current.includes(item))]
          : current.filter((item) => !options.includes(item)),
      );
    };

    return (
      <>
        <Text size="sm" c="dimmed" mb="xs">
          {t("transfer.list.hint")}
        </Text>
        <Flex className={classes.container}>
          <RenderList
            type="forward"
            label={leftLabel}
            options={data[0]}
            onTransfer={(options) => handleTransfer(0, options)}
          />
          <RenderList
            type="backward"
            label={rightLabel}
            options={data[1]}
            onTransfer={(options) => handleTransfer(1, options)}
          />
        </Flex>
        <Flex justify="flex-end" mt="lg">
          <Button
            onClick={() => handleSubmit(data[1])}
            disabled={!data[1].length}
          >
            {buttonSubmitLabel}
          </Button>
        </Flex>
      </>
    );
  },
);

interface RenderListProps {
  options: string[];
  onTransfer(options: string[]): void;
  type: "forward" | "backward";
  label: string;
}

const RenderList: FC<RenderListProps> = memo(
  ({ options, onTransfer, type, label }) => {
    const { t } = useTranslation();
    const combobox = useCombobox();
    const [value, setValue] = useState<string[]>([]);
    const [search, setSearch] = useState("");

    const handleSelectAll = (event: ChangeEvent<HTMLInputElement>) => {
      setValue(event.target.checked ? options.map((item) => item) : []);
    };

    const handleValueSelect = (selectedValue: string) => {
      setValue((current) =>
        current.includes(selectedValue)
          ? current.filter((value) => value !== selectedValue)
          : [...current, selectedValue],
      );
    };

    return (
      <div className={classes.renderList} data-type={type}>
        <Text size="sm" fw={600} mb={4}>
          {label}
        </Text>
        <Combobox store={combobox} onOptionSubmit={handleValueSelect}>
          <Combobox.EventsTarget>
            <Group wrap="nowrap" gap={0} className={classes.controls}>
              <TextInput
                leftSection={<Checkbox onChange={handleSelectAll} />}
                placeholder={t("transfer.list.search.placeholder")}
                classNames={{ input: classes.input }}
                style={{ flex: 1 }}
                value={search}
                onChange={(event) => {
                  setSearch(event.currentTarget.value);
                  combobox.updateSelectedOptionIndex();
                }}
              />
              <ActionIcon
                radius={0}
                variant="default"
                size={36}
                className={classes.control}
                onClick={() => {
                  onTransfer(value);
                  setValue([]);
                }}
              >
                <IconChevronRight className={classes.icon} />
              </ActionIcon>
            </Group>
          </Combobox.EventsTarget>
          <div className={classes.list}>
            <Combobox.Options>
              {options.length > 0 ? (
                options
                  .filter((item) =>
                    item.toLowerCase().includes(search.toLowerCase().trim()),
                  )
                  .map((item) => (
                    <RenderListItem
                      key={item}
                      item={item}
                      activeValue={value.includes(item)}
                      onMouseOver={() => combobox.resetSelectedOption()}
                    />
                  ))
              ) : (
                <Combobox.Empty>
                  {t("transfer.list.search.nothing.found")}
                </Combobox.Empty>
              )}
            </Combobox.Options>
          </div>
        </Combobox>
      </div>
    );
  },
);

interface RenderListItemProps {
  item: string;
  activeValue: boolean;
  onMouseOver(): void;
}

const RenderListItem: FC<RenderListItemProps> = memo(
  ({ item, activeValue, onMouseOver }) => {
    return (
      <Combobox.Option
        value={item}
        active={activeValue}
        onMouseOver={onMouseOver}
      >
        <Group gap="sm">
          <Checkbox
            checked={activeValue}
            onChange={() => {}}
            aria-hidden
            tabIndex={-1}
            style={{ pointerEvents: "none" }}
          />
          <span>{item}</span>
        </Group>
      </Combobox.Option>
    );
  },
);
