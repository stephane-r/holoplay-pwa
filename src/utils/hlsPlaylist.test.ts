import { describe, expect, it } from "vitest";

import { getAudioPlaylists } from "./hlsPlaylist";

const MASTER = `#EXTM3U
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-MEDIA:URI="https://a.test/met/1,/itag/233/index.m3u8?local=true",TYPE=AUDIO,GROUP-ID="233",NAME="Default",DEFAULT=YES
#EXT-X-MEDIA:URI="/itag/234/index.m3u8?local=true",TYPE=AUDIO,GROUP-ID="234",NAME="Default",DEFAULT=YES
#EXT-X-MEDIA:URI="/subs.m3u8",TYPE=SUBTITLES,GROUP-ID="vtt",NAME="English"
#EXT-X-STREAM-INF:BANDWIDTH=290288,CODECS="avc1.4D400C,mp4a.40.5",AUDIO="233"
https://a.test/itag/269/index.m3u8
`;

describe("getAudioPlaylists", () => {
  it("lists the audio-only playlists, best first", () => {
    expect(getAudioPlaylists(MASTER, "https://a.test/master.m3u8")).toEqual([
      "https://a.test/itag/234/index.m3u8?local=true",
      "https://a.test/met/1,/itag/233/index.m3u8?local=true",
    ]);
  });

  it("finds none when the audio comes with the image", () => {
    expect(
      getAudioPlaylists(
        "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\n91.m3u8",
        "https://a.test/",
      ),
    ).toEqual([]);
  });
});
