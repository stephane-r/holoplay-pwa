import type { SponsorBlockSegment } from "../types/interfaces/SponsorBlock";
import { fetchJson } from "../utils/fetchJson";
import { database } from "./database";

interface Data {
  segments: SponsorBlockSegment[] | null;
}

export const getSponsorBlockSegments = async (
  videoId: string,
): Promise<Data> => {
  const settings = await database.getSettings();
  const params = new URLSearchParams({
    deviceId: settings?.deviceId ?? "",
    videoId,
    categories: (settings?.sponsorBlockCategories ?? []).join(","),
  });

  return fetchJson<Data>(
    `${process.env.REACT_APP_API_URL}/api/sponsorBlock?${params}`,
  );
};
