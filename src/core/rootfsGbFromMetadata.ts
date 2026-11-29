export const rootfsGbFromMetadata = (metadata: Readonly<Record<string, string>> | undefined) => {
  const parsed = Number(metadata?.rootfsGb);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};
