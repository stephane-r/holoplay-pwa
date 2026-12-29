import { ActionIcon, useMantineColorScheme } from "@mantine/core";
import { IconMoonStars, IconSun } from "@tabler/icons-react";
import { memo } from "react";

import { useAppColorScheme } from "../hooks/useAppColorScheme";

export const ColorScheme = memo(() => {
  const { toggleColorScheme } = useMantineColorScheme();
  const colorScheme = useAppColorScheme();

  return (
    <ActionIcon
      variant="subtle"
      radius="xl"
      color="gray"
      size={40}
      onClick={() => toggleColorScheme()}
      title="Toggle color scheme"
      aria-label="Toggle color scheme"
    >
      {colorScheme === "dark" ? (
        <IconSun size={20} stroke={1.5} />
      ) : (
        <IconMoonStars size={20} stroke={1.5} />
      )}
    </ActionIcon>
  );
});
