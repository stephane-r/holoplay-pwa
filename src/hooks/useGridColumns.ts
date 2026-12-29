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
  // The page stops growing past 1600px of content (see App.css).
  const xxl = useMediaQuery("(min-width: 105em)", undefined, OPTIONS);

  if (xxl) return 6;
  if (xl) return 5;
  if (lg) return 4;
  if (md) return 3;
  return 2;
};
