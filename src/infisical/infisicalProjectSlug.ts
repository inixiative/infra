export const infisicalProjectSlug = (name: string) => {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug.length >= 5 ? slug : slug.padEnd(5, '0');
};
