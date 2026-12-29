import { memo } from "react";
import { useTranslation } from "react-i18next";

import { PageHeader } from "../components/PageHeader";
import { SettingsAppearance } from "../components/SettingsAppearance";
import { SettingsData } from "../components/SettingsData";
import { SettingsDevices } from "../components/SettingsDevices";
import { SettingsPlayback } from "../components/SettingsPlayback";
import { SettingsStorage } from "../components/SettingsStorage";
import classes from "./Settings.module.css";

export const SettingsPage = memo(() => {
  const { t } = useTranslation();

  return (
    <div>
      <PageHeader title={t("page.settings.title")} />
      <div className={classes.columns}>
        <div className={classes.column}>
          <SettingsAppearance />
          <SettingsPlayback />
        </div>
        <div className={classes.column}>
          <SettingsData />
          <SettingsDevices />
          <SettingsStorage />
        </div>
      </div>
    </div>
  );
});
