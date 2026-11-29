// why: creating a machine, a service or a snapshot can take longer than api-client's 15 s default.
export const slowRequestTimeoutMs = 30_000;
