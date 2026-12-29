import {
  LoadingOverlay,
  Menu,
  MantineProvider as Provider,
  Tooltip,
} from "@mantine/core";
import type { FC, PropsWithChildren } from "react";

export const MantineProvider: FC<PropsWithChildren> = ({ children }) => {
  return (
    <Provider
      defaultColorScheme="auto"
      theme={{
        breakpoints: {
          xs: "30em",
          sm: "50em",
          md: "62em",
          lg: "75em",
          xl: "90em",
        },
        components: {
          // Every Card/Paper/Alert in the app uses radius="md" — the
          // overlay that sits on top of them while they load didn't,
          // leaving square corners poking out past the rounded container
          // underneath. Set once here instead of on every call site.
          LoadingOverlay: LoadingOverlay.extend({
            defaultProps: { overlayProps: { radius: "md" } },
          }),
          // Arrows pointing at the middle of what opened the menu or
          // tooltip. Not set on Popover: selects are built on it too.
          // The arrow is drawn inside the dropdown, so a dropdown must not
          // scroll itself (it would cut the arrow): its content should.
          Menu: Menu.extend({
            defaultProps: {
              withArrow: true,
              arrowPosition: "center",
              arrowSize: 10,
            },
          }),
          MenuSub: Menu.Sub.extend({
            defaultProps: {
              withArrow: true,
              arrowPosition: "center",
              arrowSize: 10,
              offset: 8,
            },
          }),
          Tooltip: Tooltip.extend({
            defaultProps: {
              withArrow: true,
              arrowPosition: "center",
              arrowSize: 6,
            },
          }),
        },
      }}
    >
      {children}
    </Provider>
  );
};
