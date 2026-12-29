type Rgb = [number, number, number];

// Used until the artwork's colour is known.
const FALLBACK: Rgb = [0, 0, 0];

// Background luminance above which white text (and its dimmed variant)
// stops being comfortable to read: about 7.5:1 for plain white.
const MAX_LUMINANCE = 0.09;
const MAX_SATURATION = 0.7;

const parseHex = (hex: string): Rgb => {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  return match
    ? [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)]
    : FALLBACK;
};

// 0 (grey) to 1 (pure colour). Unlike HSL's saturation, near-black and
// near-white colours score low.
const getChroma = (rgb: Rgb) => (Math.max(...rgb) - Math.min(...rgb)) / 255;

export const getLuminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const hslToRgb = (h: number, s: number, l: number): Rgb => {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [channel(0), channel(8), channel(4)];
};

const rgbToHsl = (rgb: Rgb): [number, number, number] => {
  const [r, g, b] = rgb.map((channel) => channel / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  if (!delta) return [0, 0, l];
  const h =
    max === r
      ? ((g - b) / delta + 6) % 6
      : max === g
        ? (b - r) / delta + 2
        : (r - g) / delta + 4;
  return [h * 60, delta / (1 - Math.abs(2 * l - 1)), l];
};

const toHex = (rgb: Rgb) =>
  `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;

// Below this chroma, a pixel is black, grey or white: no colour to speak of.
const MIN_CHROMA = 0.08;
// From this chroma on, every pixel counts the same: what matters is the
// surface a colour covers, not how vivid it is. Otherwise a small red logo
// wins over a large, duller green background.
const FULL_CHROMA = 0.2;
const HUE_BINS = 36;
// Neighbouring bins (10° each) counted together on each side: the shades of
// one colour shouldn't compete against each other.
const HUE_SPREAD = 2;
// Share of the image that must be coloured, for it to have a main colour.
const MIN_COLORED_SHARE = 0.03;

// The colour covering the most surface, ignoring black, grey and white;
// null for a greyscale image. `pixels` is RGBA, as in ImageData.
export const pickMainColor = (pixels: ArrayLike<number>): string | null => {
  // Per hue: total weight, then weighted sums of red, green and blue.
  const bins = Array.from({ length: HUE_BINS }, () => [0, 0, 0, 0]);
  let total = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const rgb: Rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const chroma = getChroma(rgb);
    if (chroma < MIN_CHROMA) continue;
    const weight = Math.min(1, chroma / FULL_CHROMA);
    const [hue] = rgbToHsl(rgb);
    const bin = bins[Math.floor((hue / 360) * HUE_BINS) % HUE_BINS];
    bin[0] += weight;
    rgb.forEach((channel, index) => {
      bin[index + 1] += channel * weight;
    });
    total += weight;
  }

  if (total < (pixels.length / 4) * MIN_COLORED_SHARE) return null;

  let best = [0, 0, 0, 0];
  for (let center = 0; center < HUE_BINS; center += 1) {
    const sum = [0, 0, 0, 0];
    for (let offset = -HUE_SPREAD; offset <= HUE_SPREAD; offset += 1) {
      bins[(center + offset + HUE_BINS) % HUE_BINS].forEach((value, index) => {
        sum[index] += value;
      });
    }
    if (sum[0] > best[0]) best = sum;
  }

  const [weight, r, g, b] = best;
  return weight ? toHex([r / weight, g / weight, b / weight]) : null;
};

// Player background for a colour: same hue, brought to a lightness where it
// is visible yet white text stays readable on it.
export const getPlayerBackground = (color: string | null): string => {
  const [h, s, l] = rgbToHsl(color ? parseHex(color) : FALLBACK);
  const saturation = Math.min(s, MAX_SATURATION);

  let lightness = Math.max(l, saturation < 0.1 ? 0.13 : 0.24);
  let rgb = hslToRgb(h, saturation, lightness);
  while (getLuminance(rgb) > MAX_LUMINANCE) {
    lightness -= 0.01;
    rgb = hslToRgb(h, saturation, lightness);
  }

  return `rgb(${rgb.join(", ")})`;
};
