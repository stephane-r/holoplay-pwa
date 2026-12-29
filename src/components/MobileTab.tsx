import { UnstyledButton } from "@mantine/core";
import { type ComponentType, type FC, memo } from "react";
import { Link } from "react-router-dom";

import classes from "./MobileTab.module.css";

interface MobileTabProps {
  icon: ComponentType<{ size?: number; stroke?: number }>;
  label: string;
  active: boolean;
  // A link when it leads somewhere, otherwise a button.
  url?: string;
  onClick?: () => void;
}

// An entry of the mobile bottom bar.
export const MobileTab: FC<MobileTabProps> = memo(
  ({ icon: Icon, label, active, url, onClick }) => {
    const content = (
      <>
        <Icon size={22} stroke={1.5} />
        <span className={classes.label}>{label}</span>
      </>
    );

    return url ? (
      <Link
        to={url}
        className={classes.tab}
        data-active={active}
        aria-current={active ? "page" : undefined}
      >
        {content}
      </Link>
    ) : (
      <UnstyledButton
        onClick={onClick}
        className={classes.tab}
        data-active={active}
        aria-haspopup="dialog"
      >
        {content}
      </UnstyledButton>
    );
  },
);
