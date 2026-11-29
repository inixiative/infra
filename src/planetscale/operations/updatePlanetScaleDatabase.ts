import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleDatabaseSchema } from '../planetscaleDatabaseSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const updatePlanetScaleDatabase = makeApiOperation({
  key: 'databases.update',
  idempotent: true,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Update a PlanetScale database’s settings', resourceKind: 'database' },
  input: z.object({
    organization: z.string().min(1),
    database: z.string().min(1),
    allowForeignKeyConstraints: z.boolean().optional(),
    automaticMigrations: z.boolean().optional(),
    migrationTableName: z.string().optional(),
    defaultBranch: z.string().optional(),
  }),
  toRequest: ({ organization, database, ...settings }) => ({
    path: 'organizations/:organization/databases/:database',
    method: 'PATCH',
    params: { organization, database },
    body: {
      allow_foreign_key_constraints: settings.allowForeignKeyConstraints,
      automatic_migrations: settings.automaticMigrations,
      migration_table_name: settings.migrationTableName,
      default_branch: settings.defaultBranch,
    },
  }),
  parse: ({ body }) => planetscaleDatabaseSchema.parse(body),
});
