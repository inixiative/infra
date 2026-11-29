import { ApiError } from '@inixiative/api-client';

export const railwayEntity = <Entity>(entity: Entity | null | undefined): Entity => {
  if (entity === null || entity === undefined) throw new ApiError('provider_not_found');
  return entity;
};
