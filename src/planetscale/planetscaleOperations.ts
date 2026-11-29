import { defineApiOperations } from '@inixiative/api-client/operation';
import { createPlanetScaleBranch } from './operations/createPlanetScaleBranch.ts';
import { createPlanetScaleDatabase } from './operations/createPlanetScaleDatabase.ts';
import { createPlanetScalePassword } from './operations/createPlanetScalePassword.ts';
import { createPlanetScaleRole } from './operations/createPlanetScaleRole.ts';
import { createPlanetScaleServiceToken } from './operations/createPlanetScaleServiceToken.ts';
import { deletePlanetScaleBranch } from './operations/deletePlanetScaleBranch.ts';
import { fetchPlanetScaleBranch } from './operations/fetchPlanetScaleBranch.ts';
import { fetchPlanetScaleBranches } from './operations/fetchPlanetScaleBranches.ts';
import { fetchPlanetScaleDatabase } from './operations/fetchPlanetScaleDatabase.ts';
import { fetchPlanetScaleDatabases } from './operations/fetchPlanetScaleDatabases.ts';
import { fetchPlanetScaleOrganization } from './operations/fetchPlanetScaleOrganization.ts';
import { fetchPlanetScaleOrganizations } from './operations/fetchPlanetScaleOrganizations.ts';
import { fetchPlanetScalePasswords } from './operations/fetchPlanetScalePasswords.ts';
import { fetchPlanetScaleRegions } from './operations/fetchPlanetScaleRegions.ts';
import { promotePlanetScaleBranch } from './operations/promotePlanetScaleBranch.ts';
import { updatePlanetScaleBranch } from './operations/updatePlanetScaleBranch.ts';
import { updatePlanetScaleDatabase } from './operations/updatePlanetScaleDatabase.ts';

export const planetscaleOperations = defineApiOperations({
  'organizations.list': fetchPlanetScaleOrganizations,
  'organizations.read': fetchPlanetScaleOrganization,
  'regions.list': fetchPlanetScaleRegions,
  'databases.list': fetchPlanetScaleDatabases,
  'databases.read': fetchPlanetScaleDatabase,
  'databases.create': createPlanetScaleDatabase,
  'databases.update': updatePlanetScaleDatabase,
  'branches.list': fetchPlanetScaleBranches,
  'branches.read': fetchPlanetScaleBranch,
  'branches.create': createPlanetScaleBranch,
  'branches.update': updatePlanetScaleBranch,
  'branches.promote': promotePlanetScaleBranch,
  'branches.delete': deletePlanetScaleBranch,
  'passwords.list': fetchPlanetScalePasswords,
  'passwords.create': createPlanetScalePassword,
  'roles.create': createPlanetScaleRole,
  'serviceTokens.create': createPlanetScaleServiceToken,
});
