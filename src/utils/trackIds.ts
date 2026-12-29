// One id per row, even if an imported playlist has the same video twice.
export const getTrackIds = (videos: { videoId: string }[]): string[] => {
  const seen = new Map<string, number>();
  return videos.map(({ videoId }) => {
    const count = seen.get(videoId) ?? 0;
    seen.set(videoId, count + 1);
    return count === 0 ? videoId : `${videoId}#${count}`;
  });
};
