import { describe, expect, it, vi } from "vitest";

import { FetchError, fetchJson, fetchJsonArray } from "./fetchJson";

const mockFetch = (body: BodyInit | null, init?: ResponseInit) => {
  const fetchMock = vi.fn(async () => new Response(body, init));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

// Resolves with the rejection reason (and fails if the promise resolves).
const rejectionOf = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error("Expected the request to fail");
    },
    (error: FetchError) => error,
  );

const json = (value: unknown, init?: ResponseInit) =>
  mockFetch(JSON.stringify(value), {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

describe("fetchJsonArray", () => {
  it("returns the parsed array on success", async () => {
    json([{ videoId: "a" }, { videoId: "b" }]);

    await expect(fetchJsonArray("https://example.test")).resolves.toEqual([
      { videoId: "a" },
      { videoId: "b" },
    ]);
  });

  it("returns an empty array as-is", async () => {
    json([]);

    await expect(fetchJsonArray("https://example.test")).resolves.toEqual([]);
  });

  it("forwards the URL and request init to fetch", async () => {
    const fetchMock = json([]);
    const init = { method: "POST" };

    await fetchJsonArray("https://example.test/api", init);

    expect(fetchMock).toHaveBeenCalledWith("https://example.test/api", init);
  });

  it("throws the instance's message on a 200 carrying { error }", async () => {
    // Rate-limited / bot-blocked Invidious instances answer like this.
    json({ error: "Rate limited" });

    await expect(fetchJsonArray("https://example.test")).rejects.toThrow(
      "Rate limited",
    );
  });

  it("throws on a non-array object", async () => {
    json({ items: [] });

    await expect(fetchJsonArray("https://example.test")).rejects.toThrow(
      "Unexpected response format",
    );
  });

  it("throws with the error message on a non-2xx JSON response", async () => {
    json({ error: "Not found" }, { status: 404 });

    await expect(fetchJsonArray("https://example.test")).rejects.toThrow(
      "Not found",
    );
  });

  it("throws with the status on a non-2xx response without JSON", async () => {
    mockFetch("<html>Bad gateway</html>", { status: 502 });

    await expect(fetchJsonArray("https://example.test")).rejects.toThrow(
      "Request failed with status 502",
    );
  });

  it("throws on a 2xx response that isn't JSON", async () => {
    mockFetch("<html>maintenance</html>", { status: 200 });

    await expect(fetchJsonArray("https://example.test")).rejects.toThrow(
      "Request failed with status 200",
    );
  });

  it("throws on a JSON null body", async () => {
    json(null);

    await expect(fetchJsonArray("https://example.test")).rejects.toThrow();
  });

  it("propagates network errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );

    await expect(fetchJsonArray("https://example.test")).rejects.toThrow(
      "Failed to fetch",
    );
  });
});

describe("fetchJson", () => {
  it("returns a parsed object on success", async () => {
    json({ segments: [] });

    await expect(fetchJson("https://example.test")).resolves.toEqual({
      segments: [],
    });
  });

  it("accepts arrays", async () => {
    json([1, 2]);

    await expect(fetchJson("https://example.test")).resolves.toEqual([1, 2]);
  });

  it("throws on { error } payloads", async () => {
    json({ error: "Video unavailable" });

    await expect(fetchJson("https://example.test")).rejects.toThrow(
      "Video unavailable",
    );
  });

  it("exposes the HTTP status on failures", async () => {
    json({ error: "Too many requests" }, { status: 429 });

    const error = await rejectionOf(fetchJson("https://example.test"));

    expect(error).toBeInstanceOf(FetchError);
    expect(error.status).toBe(429);
    expect(error.invalidBody).toBe(false);
  });

  it("flags non-JSON bodies", async () => {
    mockFetch("<html>Bad gateway</html>", { status: 502 });

    const error = await rejectionOf(fetchJson("https://example.test"));

    expect(error).toBeInstanceOf(FetchError);
    expect(error.status).toBe(502);
    expect(error.invalidBody).toBe(true);
  });

  it("wraps network errors with a null status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );

    const error = await rejectionOf(fetchJson("https://example.test"));

    expect(error).toBeInstanceOf(FetchError);
    expect(error.status).toBeNull();
    expect(error.message).toBe("Failed to fetch");
  });
});
