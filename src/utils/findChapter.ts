import type { Chapter } from "../types/interfaces/Chapter";

export const findChapter = (chapters: Chapter[], seconds: number) =>
  chapters.find(
    (chapter) => seconds >= chapter.startTime && seconds < chapter.endTime,
  );
