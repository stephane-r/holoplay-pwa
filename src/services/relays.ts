// Public servers of ntfy (https://ntfy.sh), which pass messages and files
// between devices without an account. Not ntfy.sh itself: it refuses what web
// pages send. Before adding one, check that it delivers every message to a
// device already listening, and still has it a minute later: some spread
// their visitors over servers that don't share anything (ntfy.adminforge.de).
const HOSTUX = "https://ntfy.hostux.net";
const TEDOMUM = "https://ntfy.tedomum.fr";

// The next one is used when the first is down.
export const MESSAGE_RELAYS = [HOSTUX, TEDOMUM];
// TeDomum doesn't take files.
export const FILE_RELAYS = [HOSTUX];
