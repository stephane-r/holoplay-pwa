// Invidious instances (and the holoplay serverless API) often answer with a
// non-2xx status, an HTML error page, or a 200 carrying `{ error: "..." }`
// when they're rate-limited or bot-blocked. Parsing those blindly and typing
// the result as domain data used to crash the UI further down (e.g. spreading
// `{ error }` into a list). These helpers turn every such response into a
// thrown FetchError, so callers' react-query / try-catch error paths handle
// it — and so instance failover can tell a dead instance from a bad request.

export class FetchError extends Error {
  // HTTP status, or null when the request never got a response (network
  // error, timeout, CORS rejection).
  readonly status: number | null;
  // True when the response body wasn't JSON (HTML error/maintenance page).
  readonly invalidBody: boolean;

  constructor(
    message: string,
    {
      status = null,
      invalidBody = false,
    }: { status?: number | null; invalidBody?: boolean } = {},
  ) {
    super(message);
    this.name = "FetchError";
    this.status = status;
    this.invalidBody = invalidBody;
  }
}

const getErrorMessage = (body: unknown, status: number) => {
  if (body && typeof body === "object" && "error" in body) {
    return String((body as { error: unknown }).error);
  }
  return `Request failed with status ${status}`;
};

export const fetchJson = async <T>(
  input: string,
  init?: RequestInit,
): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch (error) {
    throw new FetchError((error as Error).message ?? "Network error");
  }

  let body: unknown = null;
  let invalidBody = false;
  try {
    body = await response.json();
  } catch {
    // Non-JSON body (HTML error page, empty response...) — handled below.
    invalidBody = true;
  }

  if (
    !response.ok ||
    body === null ||
    (typeof body === "object" && !Array.isArray(body) && "error" in body)
  ) {
    throw new FetchError(getErrorMessage(body, response.status), {
      status: response.status,
      invalidBody,
    });
  }

  return body as T;
};

export const fetchJsonArray = async <T>(
  input: string,
  init?: RequestInit,
): Promise<T[]> => {
  const body = await fetchJson<unknown>(input, init);

  if (!Array.isArray(body)) {
    throw new FetchError("Unexpected response format", { invalidBody: true });
  }

  return body as T[];
};
