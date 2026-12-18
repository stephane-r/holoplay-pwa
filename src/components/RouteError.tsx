import { Alert, Button, Flex, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";

// Rendered inside the app shell (navigation, player... stay usable) when a
// page throws, and for unknown URLs. Without it, React Router replaced the
// whole app with its default "Unexpected Application Error" screen.
export const RouteError = () => {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  if (!notFound) {
    console.error(error);
  }

  return (
    <ErrorAlert
      kind={notFound ? "notfound" : isChunkLoadError(error) ? "chunk" : "page"}
    />
  );
};

export const NotFound = () => <ErrorAlert kind="notfound" />;

// The page's own code couldn't be downloaded (a release replaced the chunk,
// or the network dropped) — nothing to do with the Invidious instance,
// which the generic message points at. Wording differs per browser.
const isChunkLoadError = (error: unknown) =>
  error instanceof TypeError &&
  /dynamically imported module|importing a module script failed/i.test(
    error.message,
  );

const ErrorAlert = ({ kind }: { kind: "notfound" | "chunk" | "page" }) => {
  const { t } = useTranslation();
  const notFound = kind === "notfound";

  return (
    <Alert
      color={notFound ? "blue" : "red"}
      icon={<IconAlertTriangle />}
      title={t(notFound ? "error.notfound.title" : "error.page.title")}
    >
      <Text>{t(`error.${kind}.message`)}</Text>
      <Flex gap="sm" mt="md">
        <Button component={Link} to="/" variant="default">
          {t("error.page.home")}
        </Button>
        {notFound ? null : (
          <Button onClick={() => window.location.reload()}>
            {t("error.page.reload")}
          </Button>
        )}
      </Flex>
    </Alert>
  );
};

// Last-resort fallback when the app shell itself fails to render: no
// Mantine/i18n providers are guaranteed to be mounted here, so plain markup.
export const RootError = () => {
  const error = useRouteError();
  console.error(error);

  return (
    <div style={{ padding: 32, fontFamily: "sans-serif" }}>
      <h1>HoloPlay</h1>
      <p>Something went wrong.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </div>
  );
};
