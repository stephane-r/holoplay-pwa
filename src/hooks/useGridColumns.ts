import { useMantineTheme } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";

// Read synchronously: starting from a wrong column count would make the
// virtualized list measure rows that are about to be laid out differently.
// (Mantine's own `useMatches` always starts from its `base` value.)
const OPTIONS = { getInitialValueInEffect: false };

export const useGridColumns = () => {
  const { breakpoints } = useMantineTheme();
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
  // Wider than the theme's breakpoints: more cards rather than bigger ones.
  const from1680 = useMediaQuery("(min-width: 105em)", undefined, OPTIONS);
  const from2400 = useMediaQuery("(min-width: 150em)", undefined, OPTIONS);
  const from2800 = useMediaQuery("(min-width: 175em)", undefined, OPTIONS);

  if (from2800) return 8;
  if (from2400) return 7;
  if (from1680) return 6;
  if (xl) return 5;
  if (lg) return 4;
  if (md) return 3;
  return 2;
};
