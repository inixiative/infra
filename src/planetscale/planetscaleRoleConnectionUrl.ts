import type { PlanetScaleRole } from './planetscaleRoleSchema.ts';

export const planetscaleRoleConnectionUrl = (role: PlanetScaleRole) => {
  if (!role.password) return null;
  const username = encodeURIComponent(role.username);
  const password = encodeURIComponent(role.password);
  const database = role.database_name ?? 'postgres';
  return `postgresql://${username}:${password}@${role.access_host_url}:5432/${database}`;
};
