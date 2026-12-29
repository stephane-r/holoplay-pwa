const DEFAULT_REGION = "US";

const getRegion = (language: string): string | null => {
  try {
    const locale = new Intl.Locale(language);
    const region = locale.region ?? locale.maximize().region;
    // Regions can also be areas of the world ("es-419").
    return region && /^[A-Z]{2}$/.test(region) ? region : null;
  } catch {
    return null;
  }
};

// The visitor's likely country, from the browser's languages by order of
// preference: "fr-CA" says it, and "fr" alone stands for where it is most
// spoken. Always a country: nothing can be trending without one.
export const getBrowserRegion = (languages: readonly string[]): string => {
  for (const language of languages) {
    const region = getRegion(language);
    if (region) return region;
  }
  return DEFAULT_REGION;
};
