const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// Whatever the case and accents: "beyonce" is in "Beyoncé".
export const includesText = (text: string, search: string) =>
  normalize(text).includes(normalize(search.trim()));
