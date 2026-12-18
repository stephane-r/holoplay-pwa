import { useQuery } from "@tanstack/react-query";
import { useLiveQuery } from "dexie-react-hooks";
import {
  type FC,
  type PropsWithChildren,
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
} from "react";

import { queryClient } from "../queryClient";
import { database } from "../services/database";
import {
  fetchInvidiousInstances,
  filterAndParseInstances,
  pickCurrentInstance,
  setAvailableInstances,
} from "../services/instances";
import type { Instance } from "../types/interfaces/Instance";
import type { RemoteDevice, Settings } from "../types/interfaces/Settings";
import { stringValueIsEmpty } from "../utils/stringValueIsEmpty";

const SettingsContext = createContext<null | {
  settings: Settings;
  noInstance: boolean;
}>(null);

export const SettingsProvider: FC<PropsWithChildren> = ({ children }) => {
  const row = useLiveQuery(() => database.getSettings());

  const rowLoaded = row !== undefined;
  const instancesQuery = useQuery({
    queryKey: ["instances"],
    queryFn: fetchInvidiousInstances,
    enabled: rowLoaded,
    staleTime: Infinity,
  });

  const instances = useMemo(
    () =>
      instancesQuery.data ? filterAndParseInstances(instancesQuery.data) : [],
    [instancesQuery.data],
  );

  // Pick an instance once the list and the settings row are both there.
  // The list is fetched once per session (staleTime: Infinity), so this
  // runs once; the row is read at that moment, not tracked afterwards.
  const pickInstance = useEffectEvent((parsedInstances: Instance[]) => {
    if (!row) return;
    const currentInstance = pickCurrentInstance(row, parsedInstances);
    setAvailableInstances(parsedInstances);
    if (currentInstance?.domain !== row.currentInstance?.domain) {
      database.updateSettings({ currentInstance });
    }
  });
  useEffect(() => {
    if (instances.length > 0 && rowLoaded) pickInstance(instances);
  }, [instances, rowLoaded]);

  // Nothing can load: no instance in use, and none to pick from (the public
  // list failed to load, or none of its instances is usable). The user has
  // to add one in the settings — with a list to pick from, pickInstance
  // sets one right away, so this doesn't flash on a first boot.
  const noInstance =
    rowLoaded &&
    !row?.currentInstance &&
    (instancesQuery.isError ||
      (instancesQuery.isSuccess && instances.length === 0));

  // Switching instance (by hand in Settings, or by failover) — or getting
  // a first one, once the user has added an instance — retries whatever
  // failed before: query keys don't include the instance, so failed lists
  // otherwise stayed failed until a reload.
  const currentDomain = row?.currentInstance?.domain;
  const previousDomain = useRef(currentDomain);
  useEffect(() => {
    if (previousDomain.current === currentDomain) return;
    previousDomain.current = currentDomain;
    if (!currentDomain) return;

    queryClient.refetchQueries({
      type: "active",
      predicate: (query) => query.state.status === "error",
    });
  }, [currentDomain]);

  const exportFileName = useMemo(() => {
    if (!row) return null;
    return stringValueIsEmpty(row.exportFileName as string)
      ? null
      : row.exportFileName;
  }, [row]);

  const settings = useMemo(
    () =>
      row
        ? ({
            ...row,
            exportFileName,
            instances,
            volume: row.volume ?? 1,
          } as Settings)
        : null,
    [row, exportFileName, instances],
  );

  const value = useMemo(
    () => (settings ? { settings, noInstance } : null),
    [settings, noInstance],
  );

  if (!value) {
    return null;
  }

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () =>
  useContext(SettingsContext)?.settings as Settings;
export const useNoInstance = () =>
  useContext(SettingsContext)?.noInstance ?? false;
export const useRemoteDevices = () =>
  useContext(SettingsContext)?.settings.devices as RemoteDevice[];
