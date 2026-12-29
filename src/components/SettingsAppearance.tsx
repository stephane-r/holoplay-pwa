import {
  type MantineColorScheme,
  SegmentedControl,
  Select,
  useMantineColorScheme,
} from "@mantine/core";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { languagesValues } from "../translations";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";

const COLOR_SCHEMES: MantineColorScheme[] = ["auto", "light", "dark"];

export const SettingsAppearance = memo(() => {
  const { t, i18n } = useTranslation();
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  // The language detected from the browser may come without a region ("fr").
  const language = languagesValues.find(
    ({ value }) => value.slice(0, 2) === i18n.language.slice(0, 2),
  )?.value;

  return (
    <SettingsGroup title={t("settings.appearance.title")}>
      <SettingsRow
        title={t("settings.theme.title")}
        description={t("settings.theme.description")}
        stacked
        control={
          <SegmentedControl
            aria-label={t("settings.theme.title")}
            radius="xl"
            color="brand"
            value={colorScheme}
            onChange={(value) => setColorScheme(value as MantineColorScheme)}
            data={COLOR_SCHEMES.map((value) => ({
              value,
              label: t(`settings.theme.${value}`),
            }))}
          />
        }
      />
      <SettingsRow
        title={t("settings.language.title")}
        description={t("settings.language.description")}
        control={
          <Select
            aria-label={t("settings.language.title")}
            w={140}
            radius="xl"
            allowDeselect={false}
            value={language ?? null}
            onChange={(value) => value && i18n.changeLanguage(value)}
            data={languagesValues}
          />
        }
      />
    </SettingsGroup>
  );
});
