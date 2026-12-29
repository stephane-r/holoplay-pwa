// YouTube's audio-only renditions of a live, best first: 128 kb/s, then 48.
const AUDIO_GROUP_PRIORITY = ["234", "233"];

const getAttribute = (line: string, name: string) =>
  line.match(new RegExp(`[:,]${name}="([^"]*)"`))?.[1];

const getRank = (group: string | undefined) => {
  const rank = AUDIO_GROUP_PRIORITY.indexOf(group ?? "");
  return rank === -1 ? AUDIO_GROUP_PRIORITY.length : rank;
};

// The audio-only playlists listed by an HLS master playlist, best first.
// Empty when the audio only comes along with the image.
export const getAudioPlaylists = (master: string, masterUrl: string) =>
  master
    .split("\n")
    .filter(
      (line) =>
        line.startsWith("#EXT-X-MEDIA:") && /[:,]TYPE=AUDIO\b/.test(line),
    )
    .map((line) => ({
      group: getAttribute(line, "GROUP-ID"),
      uri: getAttribute(line, "URI"),
    }))
    .filter((item): item is { group: string; uri: string } => Boolean(item.uri))
    .sort((a, b) => getRank(a.group) - getRank(b.group))
    .map(({ uri }) => new URL(uri, masterUrl).href);
