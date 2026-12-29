import {
  IconDeviceDesktop,
  IconDeviceMobile,
  IconDeviceTablet,
} from "@tabler/icons-react";
import { memo } from "react";

import type { RemoteDeviceType } from "../types/interfaces/Settings";

const DeviceTypeIcon = {
  desktop: IconDeviceDesktop,
  tablet: IconDeviceTablet,
  mobile: IconDeviceMobile,
};

export const DeviceIcon = memo(
  ({ type, size }: { type: RemoteDeviceType; size?: number }) => {
    const Icon = DeviceTypeIcon[type];
    return <Icon size={size} />;
  },
);
