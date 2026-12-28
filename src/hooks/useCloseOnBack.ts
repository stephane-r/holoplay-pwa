import { useEffect, useRef } from "react";

const HISTORY_KEY = "holoplayOverlay";

// Lets the browser/system Back gesture close an overlay (drawer, modal…)
// instead of navigating away, like a native app would. While `opened`, a
// dummy history entry (same URL) is pushed; Back pops it and closes the
// overlay. When the overlay is closed from the UI instead, that dummy
// entry is popped ourselves, so it doesn't leave a "dead" Back step behind.
//
// The existing history state is spread into the pushed one so React
// Router's own `idx`/`key` stay intact — it then sees the pop as a no-op
// navigation to the same location.
export const useCloseOnBack = (opened: boolean, onClose: () => void) => {
  const onCloseRef = useRef(onClose);
  const pushedRef = useRef(false);
  // `history.back()` is async: if the overlay is reopened before the pop
  // it triggered lands, that pop must not close the freshly opened one.
  const pendingBacksRef = useRef(0);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Lives for the hook's whole lifetime (not just while opened), so a pop
  // triggered by our own `history.back()` is always accounted for, even if
  // it lands after the overlay closed.
  useEffect(() => {
    const handlePopState = () => {
      if (pendingBacksRef.current > 0) {
        pendingBacksRef.current -= 1;
        return;
      }
      if (!pushedRef.current) return;
      pushedRef.current = false;
      onCloseRef.current();
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!opened) return;

    window.history.pushState(
      { ...window.history.state, [HISTORY_KEY]: true },
      "",
    );
    pushedRef.current = true;

    return () => {
      // Closed from the UI (not via Back): drop our dummy entry, but only
      // if it's still the current one — if something navigated in the
      // meantime, going back would undo that navigation instead.
      if (!pushedRef.current) return;
      pushedRef.current = false;
      if (window.history.state?.[HISTORY_KEY]) {
        pendingBacksRef.current += 1;
        window.history.back();
      }
    };
  }, [opened]);
};
