import { differenceInCalendarDays } from "date-fns";

import type { CardVideo } from "../types/interfaces/Card";

export interface HistoryVideo extends CardVideo {
  // ISO date of the play.
  createdAt?: string;
}

export interface HistoryGroup {
  // "today", "yesterday", "week", a month ("2026-11") or "older".
  id: string;
  videos: HistoryVideo[];
}

const getGroupId = (createdAt: string | undefined, now: Date) => {
  const date = new Date(createdAt ?? "");
  if (Number.isNaN(date.getTime())) return "older";

  const days = differenceInCalendarDays(now, date);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return "week";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

// Expects the latest plays first, and keeps that order.
export const groupHistory = (
  history: HistoryVideo[],
  now = new Date(),
): HistoryGroup[] => {
  const groups = new Map<string, HistoryVideo[]>();
  history.forEach((video) => {
    const id = getGroupId(video.createdAt, now);
    groups.set(id, [...(groups.get(id) ?? []), video]);
  });
  return [...groups].map(([id, videos]) => ({ id, videos }));
};

// "novembre 2026" for a month's group; null for the others.
export const formatHistoryMonth = (id: string, locale: string) => {
  const match = /^(\d{4})-(\d{2})$/.exec(id);
  if (!match) return null;
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(new Date(Number(match[1]), Number(match[2]) - 1));
};

// The history has one entry per play: only keeps each video's latest.
export const uniqueVideos = <T extends { videoId: string }>(videos: T[]) => {
  const seen = new Set<string>();
  return videos.filter(({ videoId }) => {
    if (seen.has(videoId)) return false;
    seen.add(videoId);
    return true;
  });
};
