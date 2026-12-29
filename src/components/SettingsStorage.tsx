import { Anchor, Progress, Switch } from "@mantine/core";
import { memo } from "react";
import { useTranslation } from "react-i18next";

import { useStorage } from "../hooks/useStorage";
import { useSettings } from "../providers/Settings";
import { database } from "../services/database";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";

const HAS_ANALYTICS = process.env.REACT_APP_PLAUSIBLE_ANALYTICS === "true";

export const SettingsStorage = memo(() => {
  const settings = useSettings();
  // `null` where the browser doesn't tell.
  const storage = useStorage();
  const { t } = useTranslation();

  if (!storage && !HAS_ANALYTICS) return null;

  return (
    <SettingsGroup title={t("settings.storage.group")}>
      {storage ? (
        <SettingsRow
          title={t("settings.storage.title")}
          description={t("settings.storage.usage", {
            usage: storage.formatedUsage,
            quota: storage.formatedQuota,
          })}
        >
          <Progress
            mt={12}
            value={storage.percentageUsed}
            aria-label={t("settings.storage.title")}
          />
        </SettingsRow>
      ) : null}
      {HAS_ANALYTICS ? (
        <SettingsRow
          title={t("settings.analytics.title")}
          description={
            <>
              {t("settings.analytics.description")}{" "}
              <Anchor
                inherit
                href="https://plausible.holoplay.io/holoplay.io"
                target="_blank"
                rel="noreferrer"
              >
                {t("settings.analytics.link")}
              </Anchor>
            </>
          }
          control={
            <Switch
              size="md"
              checked={settings.analytics}
              aria-label={t("settings.analytics.title")}
              onChange={() =>
                database.updateSettings({ analytics: !settings.analytics })
              }
            />
          }
        />
      ) : null}
    </SettingsGroup>
  );
});
