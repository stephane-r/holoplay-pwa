import type { FC, PropsWithChildren } from "react";

import classes from "./SidebarGroup.module.css";

interface SidebarGroupProps {
  title: string;
  collapsed: boolean;
}

export const SidebarGroup: FC<PropsWithChildren<SidebarGroupProps>> = ({
  title,
  collapsed,
  children,
}) => {
  return (
    <div
      role="group"
      aria-label={title}
      className={classes.group}
      data-collapsed={collapsed}
    >
      <div className={classes.title} aria-hidden="true">
        <span>{title}</span>
      </div>
      {children}
    </div>
  );
};
