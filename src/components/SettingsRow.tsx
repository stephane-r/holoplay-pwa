import { Text } from "@mantine/core";
import type { FC, PropsWithChildren, ReactNode } from "react";

import classes from "./SettingsRow.module.css";

interface SettingsRowProps {
  title: ReactNode;
  description?: ReactNode;
  // What changes the setting, on the right.
  control?: ReactNode;
  // Puts a wide control below the text on small screens.
  stacked?: boolean;
}

// A setting: its name and explanation, its control, and anything that comes
// with it below (children).
export const SettingsRow: FC<PropsWithChildren<SettingsRowProps>> = ({
  title,
  description,
  control,
  stacked = false,
  children,
}) => (
  <div className={classes.row}>
    <div className={classes.main} data-stacked={stacked || undefined}>
      <div className={classes.text}>
        <Text fz={15} fw={600} lh={1.4}>
          {title}
        </Text>
        {description ? (
          <Text fz={13} c="dimmed" lh={1.4} mt={2} component="div">
            {description}
          </Text>
        ) : null}
      </div>
      {control ? <div className={classes.control}>{control}</div> : null}
    </div>
    {children}
  </div>
);
