const detailLimit = 500;

export const makeErrorDetailReader =
  (key: string) =>
  (body: unknown): { detail: string } | null => {
    if (typeof body !== 'object' || body === null) return null;
    const value = (body as Record<string, unknown>)[key];
    return typeof value === 'string' && value.trim()
      ? { detail: value.slice(0, detailLimit) }
      : null;
  };
