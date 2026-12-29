import { describe, expect, it } from "vitest";

import en from "../translations/en.json";
import fr from "../translations/fr.json";
import {
  dashboardMoods,
  featuredGenres,
  filterGenreFamilies,
  genreFamilies,
  getGenreDisplayName,
} from "./genres";

const allGenres = genreFamilies.flatMap((family) => family.genres);

const labelFrom = (translations: Record<string, string>) => (name: string) =>
  translations[`genre.label.${name}`] ?? getGenreDisplayName(name);

const find = (query: string, translations: Record<string, string> = fr) =>
  filterGenreFamilies(query, labelFrom(translations)).flatMap(
    (family) => family.genres,
  );

describe("genres", () => {
  it("lists every genre in exactly one family", () => {
    expect(allGenres).toHaveLength(113);
    expect(new Set(allGenres).size).toBe(113);
  });

  it("only puts known genres on the dashboard", () => {
    const names = [...dashboardMoods, ...featuredGenres.map((g) => g.name)];
    expect(names.filter((name) => !allGenres.includes(name))).toEqual([]);
  });

  it("translates every mood and family", () => {
    for (const translations of [fr, en] as Record<string, string>[]) {
      const missing = [
        ...genreFamilies.map((family) => `genre.family.${family.id}`),
        ...genreFamilies[0].genres.map((name) => `genre.label.${name}`),
      ].filter((key) => !(key in translations));
      expect(missing).toEqual([]);
    }
  });
});

describe("filterGenreFamilies", () => {
  it("returns everything without a query", () => {
    expect(find("")).toHaveLength(113);
    expect(find("  ")).toHaveLength(113);
  });

  it("ignores accents, case and punctuation", () => {
    expect(find("ete")).toContain("Summer");
    expect(find("HIP HOP")).toEqual(["Hip-hop"]);
    expect(find("rock n roll")).toEqual(["Rock-n-roll"]);
  });

  it("matches the search term as well as the displayed label", () => {
    expect(find("party")).toEqual(["Party"]);
    expect(find("fête")).toContain("Party");
    expect(find("drum and bass")).toEqual(["Drum-and-bass"]);
    expect(find("drum & bass")).toEqual(["Drum-and-bass"]);
  });

  it("drops empty families, down to none at all", () => {
    expect(filterGenreFamilies("jazz", labelFrom(en))).toHaveLength(1);
    expect(filterGenreFamilies("zzz", labelFrom(en))).toEqual([]);
  });
});
