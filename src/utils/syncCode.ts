// 32 characters, without the ones mistaken for others (I, L, O, U).
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const GROUP_LENGTH = 4;

export const SYNC_CODE_LENGTH = 12;

export const generateSyncCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(SYNC_CODE_LENGTH)),
    (byte) => ALPHABET[byte % ALPHABET.length],
  ).join("");

// What was typed or pasted, as the code it stands for.
export const normalizeSyncCode = (value: string) =>
  value
    .toUpperCase()
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1")
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, SYNC_CODE_LENGTH);

// "K7QF2M9XRT4B" → "K7QF-2M9X-RT4B"
export const formatSyncCode = (value: string) =>
  (
    normalizeSyncCode(value).match(new RegExp(`.{1,${GROUP_LENGTH}}`, "g")) ??
    []
  ).join("-");
