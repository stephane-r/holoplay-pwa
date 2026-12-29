export type GenreMotifName =
  "bars" | "bolt" | "grid" | "keys" | "mic" | "sun" | "vinyl" | "wave";

export interface GenreFamily {
  id: string;
  color: string;
  genres: string[];
}

interface FeaturedGenre {
  name: string;
  color: string;
  motif: GenreMotifName;
}

// A genre's name is the term sent to the search, so it never changes with
// the language or with how the genre is displayed (see getGenreLabel).
// Colors all carry white text, in both themes.
export const genreFamilies: GenreFamily[] = [
  {
    id: "moods",
    color: "#0f6b6b",
    genres: [
      "Chill",
      "Party",
      "Happy",
      "Study",
      "Sleep",
      "Romance",
      "Work-out",
      "Road-trip",
      "Rainy-day",
      "Summer",
      "Sad",
      "Ambient",
      "Holidays",
    ],
  },
  {
    id: "rock",
    color: "#a32a2a",
    genres: [
      "Alt-rock",
      "Alternative",
      "Black-metal",
      "Death-metal",
      "Emo",
      "Goth",
      "Grindcore",
      "Grunge",
      "Hard-rock",
      "Hardcore",
      "Heavy-metal",
      "Industrial",
      "J-rock",
      "Metal",
      "Metal-misc",
      "Metalcore",
      "Psych-rock",
      "Punk",
      "Punk-rock",
      "Rock",
      "Rock-n-roll",
      "Rockabilly",
      "Ska",
    ],
  },
  {
    id: "electro",
    color: "#4a3fb5",
    genres: [
      "Breakbeat",
      "Chicago-house",
      "Club",
      "Dance",
      "Deep-house",
      "Detroit-techno",
      "Disco",
      "Drum-and-bass",
      "Dub",
      "Dubstep",
      "Edm",
      "Electro",
      "Electronic",
      "Garage",
      "Hardstyle",
      "House",
      "Idm",
      "J-dance",
      "Minimal-techno",
      "Post-dubstep",
      "Progressive-house",
      "Synth-pop",
      "Techno",
      "Trance",
      "Trip-hop",
    ],
  },
  {
    id: "asia",
    color: "#a83279",
    genres: [
      "Anime",
      "Cantopop",
      "J-idol",
      "J-pop",
      "K-pop",
      "Malay",
      "Mandopop",
    ],
  },
  {
    id: "latin",
    color: "#b5441c",
    genres: [
      "Bossanova",
      "Brazil",
      "Forro",
      "Latin",
      "Latino",
      "Mpb",
      "Pagode",
      "Reggaeton",
      "Salsa",
      "Samba",
      "Sertanejo",
      "Spanish",
      "Tango",
    ],
  },
  {
    id: "urban",
    color: "#8a4b12",
    genres: [
      "Blues",
      "Funk",
      "Gospel",
      "Groove",
      "Hip-hop",
      "Jazz",
      "R-n-b",
      "Soul",
    ],
  },
  {
    id: "pop",
    color: "#1f5f8b",
    genres: [
      "Acoustic",
      "Bluegrass",
      "British",
      "Country",
      "Folk",
      "Guitar",
      "Honky-tonk",
      "Piano",
      "Pop",
      "Power-pop",
      "Singer-songwriter",
      "Songwriter",
    ],
  },
  {
    id: "others",
    color: "#434754",
    genres: [
      "Afrobeat",
      "Children",
      "Classical",
      "Comedy",
      "Dancehall",
      "Disney",
      "Kids",
      "Opera",
      "Reggae",
      "Show-tunes",
      "Soundtracks",
      "World-music",
    ],
  },
];

export const dashboardMoods = [
  "Chill",
  "Party",
  "Happy",
  "Study",
  "Sleep",
  "Romance",
  "Work-out",
  "Road-trip",
  "Rainy-day",
  "Summer",
];

export const featuredGenres: FeaturedGenre[] = [
  { name: "Pop", color: "#b8336a", motif: "mic" },
  { name: "Hip-hop", color: "#8a4b12", motif: "vinyl" },
  { name: "Rock", color: "#a32a2a", motif: "bolt" },
  { name: "Electro", color: "#4a3fb5", motif: "bars" },
  { name: "Jazz", color: "#1f5f8b", motif: "keys" },
  { name: "R-n-b", color: "#7a2f8f", motif: "wave" },
  { name: "Classical", color: "#6b5a1e", motif: "keys" },
  { name: "House", color: "#0f6b6b", motif: "grid" },
  { name: "Metal", color: "#434754", motif: "bolt" },
  { name: "Reggae", color: "#2c6e3a", motif: "sun" },
  { name: "K-pop", color: "#a83279", motif: "mic" },
  { name: "Latin", color: "#b5441c", motif: "sun" },
];

// Only the names that don't read well as they are; moods and a few common
// words are translated instead (`genre.label.*`).
const DISPLAY_NAMES: Record<string, string> = {
  "R-n-b": "R&B",
  "Drum-and-bass": "Drum & bass",
  "Rock-n-roll": "Rock 'n' roll",
  Edm: "EDM",
  Idm: "IDM",
  Mpb: "MPB",
  Bossanova: "Bossa nova",
  "Black-metal": "Black metal",
  "Chicago-house": "Chicago house",
  "Death-metal": "Death metal",
  "Deep-house": "Deep house",
  "Detroit-techno": "Detroit techno",
  "Hard-rock": "Hard rock",
  "Heavy-metal": "Heavy metal",
  "Honky-tonk": "Honky tonk",
  "Minimal-techno": "Minimal techno",
  "Power-pop": "Power pop",
  "Progressive-house": "Progressive house",
  "Psych-rock": "Psych rock",
  "Show-tunes": "Show tunes",
  "World-music": "World music",
  "Metal-misc": "Metal misc",
};

export const getGenreDisplayName = (name: string) =>
  DISPLAY_NAMES[name] ?? name;

// Ignores case, accents, spaces and punctuation: "ete" finds "Été", and
// "hip hop" finds "Hip-hop".
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();

// Matches what is displayed as well as the search term, so "party" still
// finds the mood shown as "Fête".
export const filterGenreFamilies = (
  query: string,
  getLabel: (name: string) => string,
): GenreFamily[] => {
  const needle = normalize(query);

  return genreFamilies
    .map((family) => ({
      ...family,
      genres: family.genres.filter(
        (name) =>
          normalize(getLabel(name)).includes(needle) ||
          normalize(name).includes(needle),
      ),
    }))
    .filter((family) => family.genres.length > 0);
};
