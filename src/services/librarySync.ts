import {
  type LibraryPayload,
  parseLibraryPayload,
} from "../utils/libraryPayload";
import { generateSyncCode, normalizeSyncCode } from "../utils/syncCode";
import { FILE_RELAYS } from "./relays";

const TRANSFER_TIMEOUT = 30_000;
const LOOKUP_TIMEOUT = 10_000;
const IV_LENGTH = 12;
const TOPIC_LENGTH = 16;
const KEY_LENGTH = 32;
// Slows down guessing a code from the topic, which the relay sees.
const KEY_ITERATIONS = 600_000;
// Not a secret, and can't be random: the code is all the other device gets.
const KEY_SALT = "holoplay-sync-v1";

export type SyncErrorReason =
  // No relay could be reached.
  | "unavailable"
  // The browser only encrypts on https pages (and localhost).
  | "unsupported"
  // Nothing was found with this code: mistyped, or expired.
  | "invalid-code";

export class SyncError extends Error {
  readonly reason: SyncErrorReason;

  constructor(reason: SyncErrorReason) {
    super(`Library sync failed: ${reason}`);
    this.name = "SyncError";
    this.reason = reason;
  }
}

const assertSupported = () => {
  if (!globalThis.crypto?.subtle || !globalThis.CompressionStream) {
    throw new SyncError("unsupported");
  }
};

// Both where the library is put and the key to read it come from the code,
// which never leaves the devices.
const deriveFromCode = async (code: string) => {
  const secret = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(code),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bytes = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: new TextEncoder().encode(KEY_SALT),
        iterations: KEY_ITERATIONS,
      },
      secret,
      (TOPIC_LENGTH + KEY_LENGTH) * 8,
    ),
  );
  const topic = Array.from(bytes.slice(0, TOPIC_LENGTH), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.slice(TOPIC_LENGTH),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  return { topic: `holoplay-sync-${topic}`, key };
};

const encrypt = async (data: unknown, key: CryptoKey) => {
  const compressed = await new Response(
    new Blob([JSON.stringify(data)])
      .stream()
      .pipeThrough(new CompressionStream("gzip")),
  ).arrayBuffer();
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    compressed,
  );
  return new Blob([iv, encrypted]);
};

const decrypt = async (file: ArrayBuffer, key: CryptoKey): Promise<unknown> => {
  const compressed = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: file.slice(0, IV_LENGTH) },
    key,
    file.slice(IV_LENGTH),
  );
  return new Response(
    new Blob([compressed])
      .stream()
      .pipeThrough(new DecompressionStream("gzip")),
  ).json();
};

/** Puts the library on a relay, encrypted. Returns the code to get it back. */
export const sendLibrary = async (library: unknown): Promise<string> => {
  assertSupported();
  const code = generateSyncCode();
  const { topic, key } = await deriveFromCode(code);
  const body = await encrypt(library, key);

  for (const relay of FILE_RELAYS) {
    try {
      // A file name makes it a file, whatever its size.
      const response = await fetch(`${relay}/${topic}?filename=library.bin`, {
        method: "POST",
        body,
        signal: AbortSignal.timeout(TRANSFER_TIMEOUT),
      });
      if (response.ok && (await response.json()).attachment?.url) return code;
    } catch {
      // Try the next one.
    }
  }
  throw new SyncError("unavailable");
};

// The last file sent to a topic: one message per line, oldest first.
const findFileUrl = (messages: string, relay: string): string | null => {
  const urls = messages
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line).attachment?.url)
    .filter(
      (url) => typeof url === "string" && url.startsWith(`${relay}/file/`),
    );
  return urls.at(-1) ?? null;
};

// Null when the relay has nothing (anymore) for this topic.
const downloadFile = async (relay: string, topic: string) => {
  const lookup = await fetch(`${relay}/${topic}/json?poll=1&since=all`, {
    signal: AbortSignal.timeout(LOOKUP_TIMEOUT),
  });
  if (!lookup.ok) throw new SyncError("unavailable");

  const url = findFileUrl(await lookup.text(), relay);
  if (!url) return null;

  const file = await fetch(url, {
    signal: AbortSignal.timeout(TRANSFER_TIMEOUT),
  });
  if (file.status === 404) return null;
  if (!file.ok) throw new SyncError("unavailable");
  return file.arrayBuffer();
};

export const receiveLibrary = async (code: string): Promise<LibraryPayload> => {
  assertSupported();
  const { topic, key } = await deriveFromCode(normalizeSyncCode(code));
  let isRelayMissing = false;

  for (const relay of FILE_RELAYS) {
    let file: ArrayBuffer | null = null;
    try {
      file = await downloadFile(relay, topic);
    } catch {
      isRelayMissing = true;
    }
    if (file) return parseLibraryPayload(await decrypt(file, key));
  }
  // It may be on the relay that didn't answer: the code isn't to blame.
  throw new SyncError(isRelayMissing ? "unavailable" : "invalid-code");
};
