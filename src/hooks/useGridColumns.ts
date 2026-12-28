import { useMantineTheme } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";

// Read synchronously: starting from a wrong column count would make the
// virtualized list measure rows that are about to be laid out differently.
// (Mantine's own `useMatches` always starts from its `base` value.)
const OPTIONS = { getInitialValueInEffect: false };

export const useGridColumns = () => {
  const { breakpoints } = useMantineTheme();
  const sm = useMediaQuery(
    `(min-width: ${breakpoints.sm})`,
    undefined,
    OPTIONS,
  );
  const md = useMediaQuery(
    `(min-width: ${breakpoints.md})`,
    undefined,
    OPTIONS,
  );
  const lg = useMediaQuery(
    `(min-width: ${breakpoints.lg})`,
    undefined,
    OPTIONS,
  );
  const xl = useMediaQuery(
    `(min-width: ${breakpoints.xl})`,
    undefined,
    OPTIONS,
  );

  if (xl) return 6;
  if (lg) return 4;
  if (md) return 3;
  if (sm) return 2;
  return 1;
};
