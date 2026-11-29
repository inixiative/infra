// why: api-client resolves operation paths against the base URL, so a REST base must end in a slash.
export const ensureTrailingSlash = (baseUrl: string): string =>
  baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
