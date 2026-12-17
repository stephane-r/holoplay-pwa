// Invidious instances (and the holoplay serverless API) often answer with a
// non-2xx status, an HTML error page, or a 200 carrying `{ error: "..." }`
// when they're rate-limited or bot-blocked. Parsing those blindly and typing
// the result as domain data used to crash the UI further down (e.g. spreading
// `{ error }` into a list). These helpers turn every such response into a
// thrown Error, so callers' react-query / try-catch error paths handle it.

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
  const response = await fetch(input, init);

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Non-JSON body (HTML error page, empty response...) — handled below.
  }

  if (
    !response.ok ||
    body === null ||
    (typeof body === "object" && !Array.isArray(body) && "error" in body)
  ) {
    throw new Error(getErrorMessage(body, response.status));
  }

  return body as T;
};

export const fetchJsonArray = async <T>(
  input: string,
  init?: RequestInit,
): Promise<T[]> => {
  const body = await fetchJson<unknown>(input, init);

  if (!Array.isArray(body)) {
    throw new Error("Unexpected response format");
  }

  return body as T[];
};
