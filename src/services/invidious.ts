import { notifications } from "@mantine/notifications";
import { t } from "i18next";

import type { Instance } from "../types/interfaces/Instance";
import { FetchError, fetchJson, fetchJsonArray } from "../utils/fetchJson";
import { database } from "./database";
import { getAvailableInstances } from "./instances";

// How many instances one request may try (the current one included).
const MAX_ATTEMPTS = 3;
// How long an instance that just failed is skipped as a failover target.
const DEAD_INSTANCE_TTL = 5 * 60 * 1000;
const FAILOVER_NOTIFICATION_ID = "instance-failover";

const deadUntil = new Map<string, number>();

const isMarkedDead = (instance: Instance) =>
  (deadUntil.get(instance.domain) ?? 0) > Date.now();

// Errors that say "this instance is unusable right now" (no response,
// server error, blocked/rate-limited, an HTML page instead of JSON) — worth
// trying another instance. Anything else (e.g. 404 or `{ error }` for an
// invalid video id) would fail the same way everywhere.
export const isInstanceFailure = (error: unknown) => {
  if (!(error instanceof FetchError)) return false;
  if (error.status === null || error.invalidBody) return true;
  return error.status >= 500 || error.status === 403 || error.status === 429;
};

// No instance to send the request to. Retried for a moment (see
// retryWhileNoInstance): on first boot, the instance list may not be fetched
// yet. Its message is shown as-is by the pages listing results.
export class NoInstanceError extends Error {
  constructor() {
    super(t("instance.none.title"));
    this.name = "NoInstanceError";
  }
}

const getCurrentInstance = async () => {
  const settings = await database.getSettings();

  if (!settings?.currentInstance) {
    throw new NoInstanceError();
  }

  return {
    current: settings.currentInstance,
    // The user explicitly picked this instance (self-hosted or marked as
    // default): report its errors rather than silently moving elsewhere.
    pinned:
      settings.currentInstance.custom ||
      settings.defaultInstance?.domain === settings.currentInstance.domain,
  };
};

const switchToInstance = async (instance: Instance) => {
  const settings = await database.getSettings();
  // Several requests may fail over at once: only the first switch counts.
  if (settings?.currentInstance?.domain === instance.domain) return;

  await database.updateSettings({ currentInstance: instance });
  notifications.show({
    id: FAILOVER_NOTIFICATION_ID,
    title: t("instance.failover.title"),
    message: t("instance.failover.message", { domain: instance.domain }),
  });
};

/**
 * Runs `request` against the current Invidious instance. If that instance
 * is down (see isInstanceFailure), retries on the next healthy instances
 * from the public list and makes the first one that answers the new
 * current instance. Custom/default instances are never switched away from.
 */
export const withInstanceFailover = async <T>(
  request: (instance: Instance) => Promise<T>,
): Promise<T> => {
  const { current, pinned } = await getCurrentInstance();

  const candidates = pinned
    ? [current]
    : [
        current,
        ...getAvailableInstances().filter(
          (instance) =>
            instance.domain !== current.domain && !isMarkedDead(instance),
        ),
      ].slice(0, MAX_ATTEMPTS);

  let lastError: unknown;
  for (const instance of candidates) {
    try {
      const result = await request(instance);
      if (instance !== current) {
        await switchToInstance(instance);
      }
      return result;
    } catch (error) {
      if (!isInstanceFailure(error)) throw error;
      deadUntil.set(instance.domain, Date.now() + DEAD_INSTANCE_TTL);
      lastError = error;
    }
  }

  throw lastError;
};

export const invidiousFetch = <T>(path: string, init?: RequestInit) =>
  withInstanceFailover((instance) =>
    fetchJson<T>(`${instance.uri}${path}`, init),
  );

export const invidiousFetchArray = <T>(path: string, init?: RequestInit) =>
  withInstanceFailover((instance) =>
    fetchJsonArray<T>(`${instance.uri}${path}`, init),
  );

// Test-only: forget which instances were marked as dead.
export const resetInstanceHealth = () => deadUntil.clear();
