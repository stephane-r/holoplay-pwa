let requested = false;

// IndexedDB is the only copy of the user's library, and browsers may evict
// it (Safari's 7-day policy for sites not added to the home screen, Chrome
// under storage pressure) unless the origin's storage is persistent.
// Requested on the first library write rather than at startup: Firefox asks
// the user for permission, which makes more sense right after they saved
// something. Chrome grants or denies silently.
export const requestPersistentStorage = () => {
  if (requested || typeof navigator === "undefined") return;
  requested = true;

  const storage = navigator.storage;
  if (!storage?.persist || !storage.persisted) return;

  storage
    .persisted()
    .then((persisted) => (persisted ? true : storage.persist()))
    .catch(() => {
      // Not supported or denied: nothing else to do.
    });
};
