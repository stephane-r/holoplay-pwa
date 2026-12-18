// Shape of api.invidious.io's `monitor` field (an Uptime Kuma status
// entry). Every field is optional: entries without monitoring (onion, i2p,
// new instances) come back with `monitor: null`.
interface Monitor {
  url?: string;
  // Uptime percentage over the monitoring window (e.g. 99.97).
  uptime?: number;
  down?: boolean;
  down_since?: string | null;
  up_since?: string | null;
}

interface Software {
  branch: string;
  name: string;
  version: string;
}

interface Metadata {
  lastChannelRefreshedAt: number;
  updatedAt: number;
}

interface User {
  activeHalfyear: number;
  activeMonth: number;
  total: number;
}

interface Stat {
  version: string;
  openRegistrations: boolean;
  software: Software;
  metadata: Metadata;
  usage: {
    users: User;
  };
}

type InstanceTypes = "https" | "onion" | "i2p";

export interface Instance {
  domain: string;
  // `null` when the directory hasn't checked the instance.
  api: boolean | null;
  cors: boolean | null;
  flag: string;
  monitor: Monitor | null;
  region: string;
  stats: Stat;
  type: InstanceTypes;
  uri: string;
  custom: boolean;
}

export interface CustomInstance {
  domain: string;
  type: InstanceTypes;
  uri: string;
  custom: boolean;
}
