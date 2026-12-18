import type { Instance } from "../types/interfaces/Instance";
import { fetchJsonArray } from "../utils/fetchJson";

// https://api.invidious.io/instances.json returns an array of
// [domain, instanceData] tuples rather than a flat list of objects.
export type InvidiousInstanceEntry = [string, Omit<Instance, "domain">];

export const fetchInvidiousInstances = () =>
  fetchJsonArray<InvidiousInstanceEntry>(
    "https://api.invidious.io/instances.json",
  );

// Only instances this web app can actually talk to: an enabled API, CORS
// allowed (the browser calls the API directly) and plain https (onion/i2p
// aren't reachable from a regular browser). Instances the monitor currently
// reports as down are dropped, and the rest are ranked by uptime, best
// first — previously any instance with `api: true` could be picked, so the
// app could boot onto one that blocks every request.
//
// The directory reports `api`/`cors` as `null` when it hasn't checked an
// instance (yet). Those are only kept when no checked instance is left, and
// only if the monitor sees them up — unmonitored ones are often on overlay
// networks (e.g. Yggdrasil) despite the https type. One of them may well
// work, whereas an empty list leaves the app unable to load anything.
export const filterAndParseInstances = (
  instances: InvidiousInstanceEntry[],
): Instance[] => {
  const reachable = instances.filter(
    ([, instance]) =>
      instance.type === "https" && instance.monitor?.down !== true,
  );
  const checked = reachable.filter(
    ([, instance]) => instance.api === true && instance.cors === true,
  );
  const unchecked = reachable.filter(
    ([, instance]) =>
      instance.api === null &&
      instance.cors === null &&
      instance.monitor?.down === false,
  );

  return (checked.length > 0 ? checked : unchecked)
    .map(([domain, instance]) => ({
      domain,
      ...instance,
    }))
    .sort((a, b) => (b.monitor?.uptime ?? 0) - (a.monitor?.uptime ?? 0));
};

// The parsed public instance list, kept outside React so services can fail
// over to another instance without going through a component. Set by
// SettingsProvider once the list is fetched.
let availableInstances: Instance[] = [];

export const setAvailableInstances = (instances: Instance[]) => {
  availableInstances = instances;
};

export const getAvailableInstances = () => availableInstances;

interface InstanceSelection {
  currentInstance: Instance | null;
  defaultInstance: Instance | null;
}

/**
 * Picks the instance to use at boot, given the fresh public list:
 * 1. the default instance (custom, or still listed as healthy);
 * 2. the instance in use last time (custom, or still listed) — previously
 *    replaced by a random one on every boot unless it was the default, so
 *    "Use" never survived a reload;
 * 3. the current instance as-is when the list came back empty (better than
 *    wiping it);
 * 4. a random healthy one, to spread users across instances.
 */
export const pickCurrentInstance = (
  { currentInstance, defaultInstance }: InstanceSelection,
  instances: Instance[],
  random = Math.random,
): Instance | null => {
  const isUsable = (instance: Instance | null): instance is Instance =>
    Boolean(
      instance &&
      (instance.custom ||
        instances.some(({ domain }) => domain === instance.domain)),
    );

  if (isUsable(defaultInstance)) return defaultInstance;
  if (isUsable(currentInstance)) return currentInstance;
  if (instances.length === 0) return currentInstance;

  return instances[Math.floor(random() * instances.length)];
};
