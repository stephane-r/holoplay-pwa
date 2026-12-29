import type { Settings } from "../types/interfaces/Settings";

// Public servers of ntfy (https://ntfy.sh), which relay messages between
// devices without an account. Not ntfy.sh itself: it refuses messages sent
// from web pages. Devices listen on all of them, so that a sender can use
// the next one when the first is down.
const RELAYS = ["https://ntfy.adminforge.de", "https://ntfy.hostux.net"];
const SEND_TIMEOUT = 8_000;
const RECONNECT_DELAY = 60_000;
const LOCK_NAME = "holoplay-remote-play";
// How far back to look for videos sent while this device was disconnected.
const REPLAY_WINDOW = "5m";
const HANDLED_KEY = "remotePlayHandled";
const MAX_HANDLED_IDS = 50;

// Off in a new database, until the user copies the device's id or turns it on.
// Databases older than the setting don't have it: remote play was always on,
// and nothing there tells whether another device sends videos to this one.
export const isReceivingRemotePlay = ({
  receiveRemotePlay,
}: Pick<Settings, "receiveRemotePlay">) => receiveRemotePlay ?? true;

const getTopicUrl = (relay: string, deviceId: string) =>
  `${relay}/holoplay-${encodeURIComponent(deviceId.trim())}`;

interface RemotePlayMessage {
  id: string;
  videoId: string;
}

// Null for anything but a video id: whoever knows the device's id can write
// to it.
export const parseRemotePlayEvent = (
  data: string,
): RemotePlayMessage | null => {
  try {
    const { id, message } = JSON.parse(data);
    const { videoId } = JSON.parse(message);
    return typeof id === "string" &&
      typeof videoId === "string" &&
      /^[\w-]{11}$/.test(videoId)
      ? { id, videoId }
      : null;
  } catch {
    return null;
  }
};

let handledIds: string[] | undefined;

const readHandledIds = (): string[] => {
  try {
    const ids = JSON.parse(localStorage.getItem(HANDLED_KEY) ?? "[]");
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

// Relays repeat the recent messages on every connection. The handled ones are
// kept in localStorage, for a reload not to play them again.
export const markAsHandled = (id: string): boolean => {
  handledIds ??= readHandledIds();
  if (handledIds.includes(id)) return false;

  handledIds = [...handledIds, id].slice(-MAX_HANDLED_IDS);
  try {
    localStorage.setItem(HANDLED_KEY, JSON.stringify(handledIds));
  } catch {
    // Storage is full or blocked: remembered until the page is closed.
  }
  return true;
};

const listenToRelay = (
  relay: string,
  deviceId: string,
  onVideo: (videoId: string) => void,
) => {
  let source: EventSource;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const connect = () => {
    source = new EventSource(
      `${getTopicUrl(relay, deviceId)}/sse?since=${REPLAY_WINDOW}`,
    );
    source.onmessage = ({ data }) => {
      const message = parseRemotePlayEvent(data);
      if (message && markAsHandled(message.id)) onVideo(message.videoId);
    };
    source.onerror = () => {
      // The browser reconnects by itself after a network failure, but gives
      // up for good when the server answers with an error.
      if (source.readyState !== EventSource.CLOSED) return;
      clearTimeout(timer);
      timer = setTimeout(connect, RECONNECT_DELAY);
    };
  };

  connect();
  return () => {
    clearTimeout(timer);
    source.close();
  };
};

/** Calls `onVideo` when another device sends a video. Returns how to stop. */
export const listenToRemotePlay = (
  deviceId: string,
  onVideo: (videoId: string) => void,
) => {
  const controller = new AbortController();
  const { signal } = controller;

  const listen = () => {
    const stops = RELAYS.map((relay) =>
      listenToRelay(relay, deviceId, onVideo),
    );
    return () => stops.forEach((stop) => stop());
  };

  // Only one tab listens, or the video would play in each of them. Locks need
  // a secure context: without them, every tab does.
  if (!navigator.locks) {
    const stop = listen();
    signal.addEventListener("abort", stop);
  } else {
    navigator.locks
      .request(LOCK_NAME, { signal }, () => {
        const stop = listen();
        return new Promise<void>((resolve) => {
          signal.addEventListener("abort", () => {
            stop();
            resolve();
          });
        });
      })
      // Stopped while another tab was the one listening.
      .catch(() => undefined);
  }

  return () => controller.abort();
};

export interface SendToRemoteDevicePayload {
  deviceUuid: string;
  videoId: string;
}

export const sendToRemoteDevice = async ({
  deviceUuid,
  videoId,
}: SendToRemoteDevicePayload) => {
  for (const relay of RELAYS) {
    try {
      const response = await fetch(`${getTopicUrl(relay, deviceUuid)}`, {
        method: "POST",
        body: JSON.stringify({ videoId }),
        signal: AbortSignal.timeout(SEND_TIMEOUT),
      });
      if (response.ok) return;
    } catch {
      // Try the next one.
    }
  }
  throw new Error("No remote play relay is available");
};
