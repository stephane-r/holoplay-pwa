import { ActionIcon, UnstyledButton } from "@mantine/core";
import type { ComponentPropsWithRef, FC } from "react";

import classes from "./PlayerIconButton.module.css";

interface PlayerIconButtonProps extends Omit<
  ComponentPropsWithRef<"button">,
  "color" | "style"
> {
  label: string;
  // Shows this text under the icon.
  caption?: string;
  // On/off buttons: stands out when on. Leave it out for plain actions.
  active?: boolean;
}

// Secondary button of the players: a plain white icon on the player's
// coloured background.
export const PlayerIconButton: FC<PlayerIconButtonProps> = ({
  label,
  caption,
  active,
  children,
  ...props
}) => {
  if (caption) {
    return (
      <UnstyledButton
        {...props}
        className={classes.captioned}
        aria-label={label}
        aria-pressed={active}
        title={label}
      >
        {children}
        <span className={classes.caption}>{caption}</span>
      </UnstyledButton>
    );
  }

  return (
    <ActionIcon
      {...props}
      variant="transparent"
      c="white"
      size={40}
      radius="xl"
      className={classes.button}
      aria-label={label}
      aria-pressed={active}
      data-off={active === false || undefined}
      title={label}
    >
      {children}
    </ActionIcon>
  );
};
