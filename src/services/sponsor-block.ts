import type { SponsorBlockSegment } from "../types/interfaces/SponsorBlock";
import { FetchError, fetchJsonArray } from "../utils/fetchJson";
import { database } from "./database";

const API_URL = "https://sponsor.ajay.app/api/skipSegments";
// Enough for a few hundred videos to share it.
const HASH_PREFIX_LENGTH = 4;

interface Data {
  segments: SponsorBlockSegment[] | null;
}

interface ApiSegment {
  UUID: string;
  category: SponsorBlockSegment["category"];
  segment: [number, number];
  videoDuration: number;
}

interface ApiVideo {
  videoID: string;
  segments: ApiSegment[];
}

const getHashPrefix = async (videoId: string) => {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(videoId),
  );
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  )
    .join("")
    .slice(0, HASH_PREFIX_LENGTH);
};

const fetchSegments = async (
  videoId: string,
  categories: string[],
): Promise<ApiSegment[]> => {
  const params = new URLSearchParams({
    categories: JSON.stringify(categories),
  });

  // Hashing needs a secure context: not there when the app is self-hosted
  // over plain http.
  if (!globalThis.crypto?.subtle) {
    params.set("videoID", videoId);
    return fetchJsonArray<ApiSegment>(`${API_URL}?${params}`);
  }

  // Only the start of the video id's hash is sent, so SponsorBlock can't tell
  // which video is played: it answers with every one that matches.
  const videos = await fetchJsonArray<ApiVideo>(
    `${API_URL}/${await getHashPrefix(videoId)}?${params}`,
  );
  return videos.find(({ videoID }) => videoID === videoId)?.segments ?? [];
};

export const getSponsorBlockSegments = async (
  videoId: string,
): Promise<Data> => {
  const settings = await database.getSettings();
  const categories = settings?.sponsorBlockCategories ?? [];
  if (categories.length === 0) return { segments: [] };

  try {
    const segments = await fetchSegments(videoId, categories);
    return {
      segments: segments.map(
        ({ UUID, category, segment: [startTime, endTime], videoDuration }) => ({
          UUID,
          category,
          startTime,
          endTime,
          videoDuration,
        }),
      ),
    };
  } catch (error) {
    // How it says that it has no segment for a video.
    if (error instanceof FetchError && error.status === 404) {
      return { segments: [] };
    }
    throw error;
  }
};
