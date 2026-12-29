import { Chip, Group, Switch } from "@mantine/core";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useSettings } from "../providers/Settings";
import { database } from "../services/database";
import { sponsorBlockCategories } from "../utils/sponsorBlockCategories";
import { InstanceSetting } from "./InstanceSetting";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { ShortcutsSetting } from "./ShortcutsSetting";

export const SettingsPlayback = memo(() => {
  const settings = useSettings();
  const { t } = useTranslation();

  return (
    <SettingsGroup title={t("settings.playback.title")}>
      <InstanceSetting />
      <SettingsRow
        title={t("settings.youtube.title")}
        description={t("settings.youtube.description")}
        control={
          <Switch
            size="md"
            checked={settings.videoMode}
            aria-label={t("settings.youtube.title")}
            onChange={() =>
              database.updateSettings({ videoMode: !settings.videoMode })
            }
          />
        }
      />
      <SettingsRow
        title="SponsorBlock"
        description={t("settings.sponsorBlock.description")}
        control={
          <Switch
            size="md"
            checked={settings.sponsorBlock}
            aria-label="SponsorBlock"
            onChange={() =>
              database.updateSettings({ sponsorBlock: !settings.sponsorBlock })
            }
          />
        }
      >
        {settings.sponsorBlock ? (
          <Chip.Group
            multiple
            value={settings.sponsorBlockCategories}
            onChange={(categories) =>
              database.updateSettings({ sponsorBlockCategories: categories })
            }
          >
            <Group
              gap={8}
              mt={12}
              role="group"
              aria-label={t("settings.sponsorBlock.categories")}
            >
              {sponsorBlockCategories.map((category) => (
                <Chip key={category} value={category} variant="light">
                  {t(`settings.sponsorBlock.category.${category}`)}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
        ) : null}
      </SettingsRow>
      <ShortcutsSetting />
    </SettingsGroup>
  );
});
