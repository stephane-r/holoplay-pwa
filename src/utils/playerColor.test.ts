import { describe, expect, it } from "vitest";

import {
  getLuminance,
  getPlayerBackground,
  pickMainColor,
} from "./playerColor";

const parse = (rgb: string) =>
  rgb.match(/\d+/g)?.map(Number) as [number, number, number];

// An image made of flat areas: [colour, number of pixels].
const image = (...areas: [[number, number, number], number][]) =>
  areas.flatMap(([rgb, count]) =>
    Array.from({ length: count }, () => [...rgb, 255]).flat(),
  );

const channels = (color: string | null) =>
  (color?.match(/[\da-f]{2}/g) ?? []).map((hex) => parseInt(hex, 16));

const expectGreen = (color: string | null) => {
  const [r, g, b] = channels(color);
  expect(g).toBeGreaterThan(r);
  expect(g).toBeGreaterThan(b);
};

describe("pickMainColor", () => {
  it("picks a large dull green over a small vivid red", () => {
    expectGreen(
      pickMainColor(image([[70, 110, 75], 600], [[250, 20, 20], 250])),
    );
  });

  it("counts the shades of a colour together", () => {
    expectGreen(
      pickMainColor(
        image(
          [[40, 120, 40], 200],
          [[60, 150, 80], 200],
          [[90, 170, 70], 200],
          [[230, 90, 30], 300],
        ),
      ),
    );
  });

  it("ignores black, grey and white", () => {
    expectGreen(
      pickMainColor(
        image(
          [[0, 0, 0], 500],
          [[128, 128, 128], 300],
          [[255, 255, 255], 300],
          [[30, 140, 60], 100],
        ),
      ),
    );
  });

  it("groups reds from both ends of the hue circle", () => {
    const [r, g, b] = channels(
      pickMainColor(
        image([[200, 30, 45], 200], [[200, 45, 30], 200], [[30, 60, 200], 300]),
      ),
    );
    expect(r).toBeGreaterThan(g);
    expect(r).toBeGreaterThan(b);
  });

  it("finds no colour in a greyscale or empty image", () => {
    expect(
      pickMainColor(image([[20, 20, 20], 500], [[200, 202, 200], 500])),
    ).toBeNull();
    expect(pickMainColor([])).toBeNull();
  });
});

describe("getPlayerBackground", () => {
  it.each(["#ffffff", "#efc65a", "#00ff00", "#3568c9", "#ff0000", "#000000"])(
    "keeps white text readable on %s",
    (color) => {
      const luminance = getLuminance(parse(getPlayerBackground(color)));
      expect(1.05 / (luminance + 0.05)).toBeGreaterThanOrEqual(7);
    },
  );

  it("keeps the hue visible, even from a very dark colour", () => {
    const [r, g, b] = parse(getPlayerBackground("#1a0508"));
    expect(r).toBeGreaterThan(g + 40);
    expect(r).toBeGreaterThan(b + 40);
  });

  it("handles a missing or invalid colour", () => {
    expect(getPlayerBackground(null)).toBe(getPlayerBackground("#000000"));
    expect(getPlayerBackground("nope")).toBe(getPlayerBackground("#000000"));
  });
});
