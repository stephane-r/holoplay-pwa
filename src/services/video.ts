import { t } from "i18next";

import type { Video } from "../types/interfaces/Video";
import { parseChapters } from "../utils/chapters";
import { fetchJson } from "../utils/fetchJson";
import { getAudioPlaylists } from "../utils/hlsPlaylist";
import { withInstanceFailover } from "./invidious";

// Audio itags, best first: Opus (webm) then AAC (m4a), high to low bitrate.
const AUDIO_ITAG_PRIORITY = ["251", "250", "249", "140", "139"];
// The DASH manifest and `latest_version` are served by invidious-companion,
// which instances load-balance over several servers — some of them blocked
// by YouTube at any given time. Each attempt can land on a different one,
// so a few attempts turn a ~15% per-request success rate into a decent
// overall one.
const MANIFEST_ATTEMPTS = 5;
const LATEST_VERSION_ATTEMPTS = 3;
const REQUEST_TIMEOUT = 10_000;

const audioRank = (itag: string) => {
  const rank = AUDIO_ITAG_PRIORITY.indexOf(String(itag));
  return rank === -1 ? AUDIO_ITAG_PRIORITY.length : rank;
};

const isAudio = (type?: string) => /^audio\//i.test(type ?? "");

// Direct stream URLs from the video's own API response: audio-only
// adaptive formats first (best first), then the muxed formatStreams (an
// <audio> element plays their audio track just fine).
const getDirectSources = (video: Video) => {
  const audio = (video.adaptiveFormats ?? [])
    .filter((format) => format.url && isAudio(format.type))
    .sort((a, b) => audioRank(a.itag) - audioRank(b.itag))
    .map((format) => format.url);
  const muxed = (video.formatStreams ?? [])
    .filter((format) => format.url)
    .map((format) => format.url);
  return [...audio, ...muxed];
};

// When YouTube blocks the instance's own extraction, the API comes back
// with empty adaptiveFormats/formatStreams (and lengthSeconds 0) while the
// DASH manifest, served by invidious-companion, may still list working
// audio stream URLs.
const getManifestSources = async (dashUrl: string) => {
  for (let attempt = 0; attempt < MANIFEST_ATTEMPTS; attempt += 1) {
    try {
      const request = await fetch(dashUrl, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      });
      if (!request.ok) continue;
      const manifest = new DOMParser().parseFromString(
        await request.text(),
        "application/xml",
      );
      const sources = Array.from(
        manifest.querySelectorAll(
          'AdaptationSet[mimeType^="audio/"] Representation',
        ),
      )
        .map((representation) => ({
          itag: representation.getAttribute("id") ?? "",
          url: representation.querySelector("BaseURL")?.textContent?.trim(),
        }))
        .filter((source): source is { itag: string; url: string } =>
          Boolean(source.url),
        )
        .sort((a, b) => audioRank(a.itag) - audioRank(b.itag))
        .map((source) => source.url);
      if (sources.length > 0) return sources;
    } catch {
      // Timeout, network error or unparsable manifest: next attempt.
    }
  }
  return [];
};

// Last resort: the instance's `latest_version` endpoint, which redirects
// to the stream itself. Can't be checked up front (that would download
// it), so each attempt is just another URL to try — the `attempt` param
// only makes each one distinct, so the player retries rather than reusing
// a failed response, and lands on another companion server.
const getLatestVersionSources = (instanceUri: string, videoId: string) =>
  ["251", "140"].flatMap((itag) =>
    Array.from(
      { length: LATEST_VERSION_ATTEMPTS },
      (_, attempt) =>
        `${instanceUri}/latest_version?id=${videoId}&itag=${itag}&attempt=${attempt}`,
    ),
  );

const toAbsolute = (url: string, instanceUri: string) =>
  url.startsWith("/") ? `${instanceUri}${url}` : url;

// A live is an HLS playlist. `local` makes the instance relay it: YouTube
// doesn't let other sites read it. The other URLs of the API response are
// pieces of the live, not something to play.
const getLiveSources = async (hlsUrl: string) => {
  const url = new URL(hlsUrl);
  url.searchParams.set("local", "true");
  try {
    const request = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    const audio = request.ok
      ? getAudioPlaylists(await request.text(), url.href)
      : [];
    if (audio.length > 0) return audio;
  } catch {
    // Timeout or network error: the player tries it, then falls back.
  }
  return [url.href];
};

export interface VideoWithSources {
  video: Video;
  // Playable URLs, best first: the player moves on to the next one when
  // one fails to load (see PlaybackService.tryNextSource).
  sources: string[];
}

export const getVideo = async (videoId: string): Promise<VideoWithSources> => {
  // Invidious responds with `{ error: "..." }` (and a non-2xx status) for a
  // missing/unavailable video rather than a Video object — invidiousFetch
  // throws that message (e.g. "This backend encountered an error. Please
  // switch backends, or try again later.") instead of returning it, and
  // fails over to another instance when this one is down. Stream URLs are
  // instance-specific, so they're built from whichever instance answered.
  const { data, instanceUri } = await withInstanceFailover(
    async (instance) => ({
      data: await fetchJson<Video>(`${instance.uri}/api/v1/videos/${videoId}`, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      }),
      instanceUri: instance.uri,
    }),
  );

  const video = data as Video;
  if (video.liveNow && video.hlsUrl) {
    video.chapters = [];
    return {
      video,
      sources: await getLiveSources(toAbsolute(video.hlsUrl, instanceUri)),
    };
  }

  video.chapters = parseChapters(
    video.description,
    video.descriptionHtml,
    // Unknown (0) when the streams came from the manifest fallback: the
    // last chapter then simply runs to the end.
    video.lengthSeconds || Infinity,
  );

  let sources = getDirectSources(video);
  if (sources.length === 0 && video.dashUrl) {
    sources = await getManifestSources(toAbsolute(video.dashUrl, instanceUri));
  }
  if (sources.length === 0 && video.hlsUrl) {
    sources = [video.hlsUrl];
  }
  sources = [
    ...sources.map((url) => toAbsolute(url, instanceUri)),
    ...getLatestVersionSources(instanceUri, videoId),
  ];

  return { video, sources };
};

export const NO_STREAM_ERROR = () => t("player.error.no.stream");
