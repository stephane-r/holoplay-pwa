import { pickMainColor } from "./playerColor";

// Plenty to tell which colour covers the most surface.
const SAMPLE_WIDTH = 96;
const SAMPLE_HEIGHT = 54;

// Rejects when the image can't be loaded, or read (no CORS headers).
const readMainColor = async (url: string): Promise<string | null> => {
  const image = new Image();
  // Without it, the canvas can't be read back.
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE_WIDTH;
  canvas.height = SAMPLE_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(image, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);

  return pickMainColor(
    context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data,
  );
};

// Many instances redirect their thumbnails without CORS headers: the image
// displays fine, but its pixels can't be read. This image proxy (which some
// of them redirect to) allows it, without contacting YouTube directly.
const getReadableThumbnailUrl = (videoId: string) =>
  `https://wsrv.nl/?url=https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg&w=${SAMPLE_WIDTH}`;

// The main colour of a video's thumbnail, or null when it has none
// (greyscale) or can't be read.
export const extractMainColor = async (
  videoId: string,
  thumbnailUrl: string,
): Promise<string | null> => {
  for (const url of [thumbnailUrl, getReadableThumbnailUrl(videoId)]) {
    try {
      return await readMainColor(url);
    } catch {
      // Next one.
    }
  }
  return null;
};
