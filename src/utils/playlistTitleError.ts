import { t } from "i18next";

import { PlaylistTitleError } from "../services/database";

// Message to show under a playlist title input, or null when the error
// isn't a title validation error (then it's rethrown by the caller).
export const getPlaylistTitleErrorMessage = (error: unknown) =>
  error instanceof PlaylistTitleError
    ? t(`playlist.title.error.${error.reason}`)
    : null;
