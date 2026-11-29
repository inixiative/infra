import type { PlanetScaleRole } from './planetScaleRole.ts';

export const planetscaleRoleConnectionUrl = (role: PlanetScaleRole) => {
  if (!role.password) return null;
  const username = encodeURIComponent(role.username);
  const password = encodeURIComponent(role.password);
  return `postgresql://${username}:${password}@${role.access_host_url}:5432/postgres`;
};
