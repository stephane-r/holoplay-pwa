import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { receiveLibrary, sendLibrary } from "./librarySync";

const RELAYS = vi.hoisted(() => ["https://first.test", "https://second.test"]);
vi.mock("./relays", () => ({ FILE_RELAYS: RELAYS }));

const library = [
  { title: "Été", videos: [{ videoId: "dQw4w9WgXcQ", title: "Song" }] },
];

// Relays keeping files in memory, like ntfy does.
const createRelays = () => {
  const files = new Map<string, Blob>();
  const down = new Set<string>();
  const fetch = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    if (down.has(url.origin)) throw new TypeError("Failed to fetch");
    const topic = url.pathname.split("/")[1];

    if (init?.method === "POST") {
      const fileUrl = `${url.origin}/file/${topic}.bin`;
      files.set(fileUrl, init.body as Blob);
      return Response.json({ attachment: { url: fileUrl } });
    }
    if (topic === "file") {
      const file = files.get(input);
      return new Response(file ?? null, { status: file ? 200 : 404 });
    }
    const fileUrl = `${url.origin}/file/${topic}.bin`;
    return new Response(
      files.has(fileUrl)
        ? `${JSON.stringify({ attachment: { url: fileUrl } })}\n`
        : "",
    );
  });
  return { files, down, fetch };
};

let relays: ReturnType<typeof createRelays>;

beforeEach(() => {
  relays = createRelays();
  vi.stubGlobal("fetch", relays.fetch);
});
afterEach(() => vi.unstubAllGlobals());

describe("library sync", () => {
  it("gives the library back with the code, however it is typed", async () => {
    const code = await sendLibrary(library);
    const { playlists } = await receiveLibrary(
      ` ${code.toLowerCase().slice(0, 4)}-${code.slice(4)}`,
    );
    expect(playlists).toHaveLength(1);
    expect(playlists[0].title).toBe("Été");
    expect(playlists[0].videos[0].videoId).toBe("dQw4w9WgXcQ");
  });

  it("shows the relay neither the code nor the library", async () => {
    const code = await sendLibrary(library);
    const [url] = relays.fetch.mock.calls[0];
    expect(url).not.toContain(code);
    const [file] = relays.files.values();
    const content = new TextDecoder("latin1").decode(await file.arrayBuffer());
    expect(content).not.toContain("dQw4w9WgXcQ");
    // Nor the start of a gzip file: it's encrypted, not only compressed.
    expect(content.slice(12, 14)).not.toBe("\x1f\x8b");
  });

  it("uses the next relay when the first is down", async () => {
    relays.down.add(RELAYS[0]);
    const code = await sendLibrary(library);
    expect((await receiveLibrary(code)).playlists).toHaveLength(1);
  });

  it("tells a wrong code from a relay that doesn't answer", async () => {
    await expect(receiveLibrary("0000-0000-0000")).rejects.toMatchObject({
      reason: "invalid-code",
    });
    relays.down.add(RELAYS[0]);
    await expect(receiveLibrary("0000-0000-0000")).rejects.toMatchObject({
      reason: "unavailable",
    });
  });

  it("fails when no relay takes the library", async () => {
    RELAYS.forEach((relay) => relays.down.add(relay));
    await expect(sendLibrary(library)).rejects.toMatchObject({
      reason: "unavailable",
    });
  });

  it("says so where the browser can't encrypt", async () => {
    vi.stubGlobal("crypto", {});
    await expect(sendLibrary(library)).rejects.toMatchObject({
      reason: "unsupported",
    });
  });
});
