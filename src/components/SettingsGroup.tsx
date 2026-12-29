import { Title } from "@mantine/core";
import { type FC, type PropsWithChildren, useId } from "react";

import classes from "./SettingsGroup.module.css";

interface SettingsGroupProps {
  title: string;
}

export const SettingsGroup: FC<PropsWithChildren<SettingsGroupProps>> = ({
  title,
  children,
}) => {
  const id = useId();

  return (
    <section aria-labelledby={id}>
      <Title order={2} id={id} className={classes.title}>
        {title}
      </Title>
      <div className={classes.rows}>{children}</div>
    </section>
  );
};
