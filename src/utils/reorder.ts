export const moveItem = <T>(items: T[], from: number, to: number): T[] => {
  const result = [...items];
  const [item] = result.splice(from, 1);
  if (item !== undefined) result.splice(to, 0, item);
  return result;
};

interface WithVideoId {
  videoId: string;
}

/**
 * Applies a playlist's new order to a queue started from it. The queue may
 * have more or fewer videos than the playlist: those it doesn't share stay
 * where they are. Null when the queue has an order of its own (shuffled).
 */
export const followOrder = <T extends WithVideoId>(
  queue: T[],
  before: WithVideoId[],
  after: WithVideoId[],
): T[] | null => {
  const getRanks = (videos: WithVideoId[]) =>
    new Map(videos.map(({ videoId }, index) => [videoId, index]));
  const ranksBefore = getRanks(before);
  const ranksAfter = getRanks(after);
  const isShared = ({ videoId }: T) =>
    ranksBefore.has(videoId) && ranksAfter.has(videoId);

  const shared = queue.filter(isShared);
  const followsBefore = shared.every(
    ({ videoId }, index) =>
      index === 0 ||
      ranksBefore.get(shared[index - 1].videoId)! <= ranksBefore.get(videoId)!,
  );
  if (!followsBefore) return null;

  const sorted = [...shared].sort(
    (a, b) => ranksAfter.get(a.videoId)! - ranksAfter.get(b.videoId)!,
  );
  let next = 0;
  return queue.map((video) => (isShared(video) ? sorted[next++] : video));
};
