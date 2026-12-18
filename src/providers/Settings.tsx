import { notifications } from "@mantine/notifications";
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
import { useTranslation } from "react-i18next";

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

const SettingsContext = createContext<null | { settings: Settings }>(null);

export const SettingsProvider: FC<PropsWithChildren> = ({ children }) => {
  const row = useLiveQuery(() => database.getSettings());
  const { t } = useTranslation();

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

  // api.invidious.io itself is down: the last used instance (if any) keeps
  // working; with none at all, nothing can load, so say what to do.
  const handleInstancesError = useEffectEvent(() => {
    if (row && !row.currentInstance) {
      notifications.show({
        id: "instances-unavailable",
        color: "red",
        autoClose: false,
        title: t("instance.list.error.title"),
        message: t("instance.list.error.message"),
      });
    }
  });
  useEffect(() => {
    if (instancesQuery.isError) handleInstancesError();
  }, [instancesQuery.isError]);

  // Switching instance (by hand in Settings, or by failover) retries
  // whatever failed on the previous one — query keys don't include the
  // instance, so failed lists otherwise stayed failed until a reload.
  const currentDomain = row?.currentInstance?.domain;
  const previousDomain = useRef(currentDomain);
  useEffect(() => {
    if (previousDomain.current === currentDomain) return;
    const hadInstance = previousDomain.current !== undefined;
    previousDomain.current = currentDomain;
    if (!hadInstance) return;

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

  const value = useMemo(() => (settings ? { settings } : null), [settings]);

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
export const useRemoteDevices = () =>
  useContext(SettingsContext)?.settings.devices as RemoteDevice[];
