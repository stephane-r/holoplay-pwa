import type {
  Card,
  CardChannel,
  CardPlaylist,
  CardVideo,
} from "../types/interfaces/Card";

// The library exchange format (export files, sync backups) is a list of
// playlists where favorites are a pseudo-playlist titled "Favorites" holding
// `cards`. It's kept as-is for compatibility with existing files, other
// devices and older app versions, even though favorites are stored in their
// own table locally.
export const FAVORITES_TITLE = "Favorites";

interface ImportedPlaylist {
  title: string;
  playlistId?: string;
  videos: CardVideo[];
}

export interface LibraryPayload {
  favorites: Card[];
  playlists: ImportedPlaylist[];
}

export class InvalidLibraryError extends Error {
  constructor() {
    super("Invalid or empty library file");
    this.name = "InvalidLibraryError";
  }
}

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const VIDEO_TYPES = ["video", "livestream", "scheduled"];

// Invidious' own export only lists video ids: build a minimal card from
// it. The thumbnail path is resolved against the current instance, like
// every other relative thumbnail.
const videoFromId = (videoId: string): CardVideo => ({
  type: "video",
  videoId,
  title: videoId,
  thumbnail: `/vi/${videoId}/mqdefault.jpg`,
  liveNow: false,
  lengthSeconds: 0,
});

const parseVideo = (value: unknown): CardVideo | null => {
  if (isNonEmptyString(value)) return videoFromId(value);
  if (!isRecord(value) || !isNonEmptyString(value.videoId)) return null;

  return {
    ...(value as unknown as CardVideo),
    type: VIDEO_TYPES.includes(value.type as string)
      ? (value.type as CardVideo["type"])
      : "video",
    title: isNonEmptyString(value.title) ? value.title : value.videoId,
    thumbnail: typeof value.thumbnail === "string" ? value.thumbnail : "",
    liveNow: Boolean(value.liveNow),
    lengthSeconds:
      typeof value.lengthSeconds === "number" ? value.lengthSeconds : 0,
  };
};

const parseVideos = (value: unknown): CardVideo[] =>
  Array.isArray(value)
    ? value.map(parseVideo).filter((video) => video !== null)
    : [];

const parseCard = (value: unknown): Card | null => {
  if (!isRecord(value)) return null;

  switch (value.type) {
    case "channel":
      return isNonEmptyString(value.authorId)
        ? (value as unknown as CardChannel)
        : null;
    case "playlist": {
      const hasId =
        isNonEmptyString(value.playlistId) || typeof value.ID === "number";
      if (!hasId || !isNonEmptyString(value.title)) return null;
      return {
        ...(value as unknown as CardPlaylist),
        videos: parseVideos(value.videos),
      };
    }
    default:
      return parseVideo(value);
  }
};

const dedupeBy = <T>(items: T[], key: (item: T) => string) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const id = key(item);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

export const getFavoriteKey = (card: Card): string => {
  switch (card.type) {
    case "channel":
      return card.authorId;
    case "playlist":
      return String(card.playlistId ?? card.ID);
    default:
      return card.videoId;
  }
};

/**
 * Validates and normalizes an export file / sync backup into favorites and
 * playlists, whatever it came from:
 * - a HoloPlay export (`{ playlists: [...] }`) or sync backup (`[...]`);
 * - an Invidious export (`{ playlists: [{ title, videos: ["id", ...] }] }`).
 * Malformed entries are dropped (instead of crashing the import screen or
 * writing junk); playlists sharing a title are merged. Throws
 * InvalidLibraryError when nothing usable is left.
 */
export const parseLibraryPayload = (raw: unknown): LibraryPayload => {
  const entries = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.playlists)
      ? raw.playlists
      : null;

  if (!entries) throw new InvalidLibraryError();

  const favorites: Card[] = [];
  const playlists = new Map<string, ImportedPlaylist>();

  for (const entry of entries) {
    if (!isRecord(entry) || !isNonEmptyString(entry.title)) continue;
    const title = entry.title.trim();

    if (title === FAVORITES_TITLE) {
      const cards = Array.isArray(entry.cards) ? entry.cards : entry.videos;
      if (Array.isArray(cards)) {
        favorites.push(...cards.map(parseCard).filter((card) => card !== null));
      }
      continue;
    }

    const key = title.toLowerCase();
    const videos = parseVideos(entry.videos);
    const existing = playlists.get(key);

    if (existing) {
      existing.videos.push(...videos);
    } else {
      playlists.set(key, {
        title,
        ...(isNonEmptyString(entry.playlistId)
          ? { playlistId: entry.playlistId }
          : {}),
        videos,
      });
    }
  }

  const result: LibraryPayload = {
    favorites: dedupeBy(favorites, getFavoriteKey),
    playlists: [...playlists.values()].map((playlist) => ({
      ...playlist,
      videos: dedupeBy(playlist.videos, (video) => video.videoId),
    })),
  };

  if (result.favorites.length === 0 && result.playlists.length === 0) {
    throw new InvalidLibraryError();
  }

  return result;
};

// Titles shown in the import/export transfer lists.
export const getLibraryTitles = ({ favorites, playlists }: LibraryPayload) => [
  ...(favorites.length > 0 ? [FAVORITES_TITLE] : []),
  ...playlists.map(({ title }) => title),
];

export const pickFromLibrary = (
  payload: LibraryPayload,
  titles: string[],
): LibraryPayload => ({
  favorites: titles.includes(FAVORITES_TITLE) ? payload.favorites : [],
  playlists: payload.playlists.filter(({ title }) => titles.includes(title)),
});
