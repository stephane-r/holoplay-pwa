import { notifications } from "@mantine/notifications";
import { useLiveQuery } from "dexie-react-hooks";
import {
  type FC,
  type PropsWithChildren,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "react-query";

import { queryClient } from "../queryClient";
import { database } from "../services/database";
import {
  type InvidiousInstanceEntry,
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
  const [instances, setInstances] = useState<Instance[]>([]);
  const { t } = useTranslation();

  const handleSuccess = useCallback(
    (data: InvidiousInstanceEntry[]) => {
      if (!row || instances.length > 0) return;

      const parsedInstances = filterAndParseInstances(data);
      const currentInstance = pickCurrentInstance(row, parsedInstances);

      setAvailableInstances(parsedInstances);
      setInstances(parsedInstances);
      if (currentInstance?.domain !== row.currentInstance?.domain) {
        database.updateSettings({ currentInstance });
      }
    },
    [instances.length, row],
  );

  // api.invidious.io itself is down: the last used instance (if any) keeps
  // working; with none at all, nothing can load, so say what to do.
  const handleError = useCallback(() => {
    if (row && !row.currentInstance) {
      notifications.show({
        id: "instances-unavailable",
        color: "red",
        autoClose: false,
        title: t("instance.list.error.title"),
        message: t("instance.list.error.message"),
      });
    }
  }, [row, t]);

  useQuery("instances", () => fetchInvidiousInstances(), {
    onSuccess: handleSuccess,
    onError: handleError,
    enabled: row !== undefined && instances.length === 0,
  });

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
      active: true,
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
