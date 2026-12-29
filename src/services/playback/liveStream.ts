export interface LiveStream {
  close: () => void;
  // The stream reports its own errors: the element's are part of what it
  // recovers from.
  handlesErrors: boolean;
}

interface LiveStreamCallbacks {
  onReady: () => void;
  onError: () => void;
}

export type OpenLiveStream = (
  element: HTMLMediaElement,
  url: string,
  callbacks: LiveStreamCallbacks,
) => LiveStream;

// Safari plays HLS by itself, and keeps doing so in the background on iOS.
// Told apart by an AirPlay method only it has: other browsers may claim to
// support HLS too, less reliably.
const isSafari = (element: HTMLMediaElement) =>
  "webkitShowPlaybackTargetPicker" in element;

/**
 * Plays a live (an HLS playlist, updated as it goes) from its latest moment.
 * hls.js is only downloaded for the first one, and not at all in Safari.
 */
export const openLiveStream: OpenLiveStream = (
  element,
  url,
  { onReady, onError },
) => {
  if (isSafari(element)) {
    element.src = url;
    onReady();
    return {
      handlesErrors: false,
      close: () => {
        element.removeAttribute("src");
        element.load();
      },
    };
  }

  let closed = false;
  let destroy = () => {};

  import("hls.js/light")
    .then(({ default: Hls }) => {
      if (closed) return;
      if (!Hls.isSupported()) {
        onError();
        return;
      }
      const hls = new Hls({
        // A live has no end to count down to.
        liveDurationInfinity: true,
        // Seconds already played: there's no going back.
        backBufferLength: 10,
      });
      destroy = () => hls.destroy();

      let recovered = false;
      hls.on(Hls.Events.MANIFEST_PARSED, onReady);
      hls.on(Hls.Events.ERROR, (_, { fatal, type }) => {
        if (!fatal || closed) return;
        if (type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
          recovered = true;
          hls.recoverMediaError();
          // Recovering reloads the element, which stops it.
          element.play().catch(() => {});
          return;
        }
        onError();
      });
      hls.loadSource(url);
      hls.attachMedia(element);
    })
    .catch(() => {
      if (!closed) onError();
    });

  return {
    handlesErrors: true,
    close: () => {
      closed = true;
      destroy();
    },
  };
};
