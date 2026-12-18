import { database } from "./database";

export interface PingRemotePlayResponse {
  deviceId: string;
  videoId: string;
}

export const pingRemotePlay =
  async (): Promise<PingRemotePlayResponse | null> => {
    const settings = await database.getSettings();
    const request = await fetch(
      `${process.env.REACT_APP_API_URL}/api/remotePlay?deviceUuid=${
        settings?.deviceId
      }`,
    );
    const { data } = await request.json();
    // A query can't resolve to undefined: "nothing to play" is null.
    return data ?? null;
  };

export interface SendToRemoteDevicePayload {
  deviceUuid: string;
  videoId: string;
}

export const sendToRemoteDevice = ({
  deviceUuid,
  videoId,
}: SendToRemoteDevicePayload) => {
  return fetch(`${process.env.REACT_APP_API_URL}/api/remotePlay`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      deviceUuid,
      videoId,
    }),
  });
};

export const clearRemoteDevice = (deviceUuid: string) => {
  return fetch(
    `${process.env.REACT_APP_API_URL}/api/clearRemotePlay?deviceUuid=${deviceUuid}`,
  );
};
