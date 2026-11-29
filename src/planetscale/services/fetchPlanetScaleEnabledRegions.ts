import type { ApiClient } from '@inixiative/api-client';
import { fetchAllApiPages } from '@inixiative/api-client/http/pagination';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchPlanetScaleRegions } from '../operations/fetchPlanetScaleRegions.ts';
import type { PlanetScaleRegion } from '../planetScaleRegion.ts';
import { planetscalePagination } from '../planetscalePagination.ts';

export const fetchPlanetScaleEnabledRegions = async (
  client: ApiClient,
  { organization }: { organization: string },
  options?: ApiOperationOptions,
) => {
  const regions = await fetchAllApiPages<{ data: PlanetScaleRegion[] }, PlanetScaleRegion>(
    planetscalePagination,
    { fetchPage: (page) => fetchPlanetScaleRegions(client, { organization, ...page }, options) },
  );
  return regions.filter((region) => region.enabled);
};
