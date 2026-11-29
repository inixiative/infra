import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ReadyWaitOptions } from '../../core/readyWaitOptions.ts';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { deployRailwayTemplate } from '../operations/deployRailwayTemplate.ts';
import { fetchRailwayServicesPage } from '../operations/fetchRailwayServicesPage.ts';
import { fetchRailwayTemplate } from '../operations/fetchRailwayTemplate.ts';
import { renameRailwayService } from '../operations/renameRailwayService.ts';
import type { RailwayNamedResource } from '../railwayContracts.ts';
import { waitForRailwayWorkflow } from './waitForRailwayWorkflow.ts';

type TemplateVariable = { defaultValue?: unknown; isOptional?: unknown };
type TemplateService = { name?: unknown; variables?: Record<string, TemplateVariable | null> };

const fillTemplateVariables = (
  config: Record<string, unknown>,
  values: Readonly<Record<string, string>>,
) => {
  const services = (config.services ?? {}) as Record<string, TemplateService>;
  const filled = Object.fromEntries(
    Object.entries(services).map(([serviceId, service]) => {
      const variables = Object.entries(service.variables ?? {}).map(([key, variable]) => {
        if (!variable) return [key, variable];
        const defaultValue =
          typeof variable.defaultValue === 'string' && variable.defaultValue
            ? variable.defaultValue
            : undefined;
        const value = values[key] ?? defaultValue;
        if (value === undefined && variable.isOptional !== true)
          throw new ApiError(
            'invalid_request',
            400,
            null,
            `template variable ${key} needs a value`,
          );
        if (value === undefined) return [key, variable];
        return [key, { ...variable, value }];
      });
      return [serviceId, { ...service, variables: Object.fromEntries(variables) }];
    }),
  );
  return { ...config, services: filled };
};

export const ensureRailwayDatabase = async (
  client: ApiClient,
  input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly database: 'postgres' | 'mysql' | 'redis' | 'mongo';
    readonly name: string;
    readonly variables?: Readonly<Record<string, string>>;
  },
  options: ReadyWaitOptions = {},
): Promise<RailwayNamedResource> => {
  const { intervalMs, waitMs, ...callOptions } = options;
  const { projectId, environmentId } = input;
  const fetchServices = () =>
    fetchAllRailwayNodes((page) =>
      fetchRailwayServicesPage(client, { ...page, projectId }, callOptions),
    );
  const before = await fetchServices();
  const existing = before.find((service) => service.name === input.name);
  if (existing) return existing;

  const template = await fetchRailwayTemplate(client, { code: input.database }, callOptions);
  const serializedConfig = fillTemplateVariables(
    template.serializedConfig ?? {},
    input.variables ?? {},
  );
  const { workflowId } = await deployRailwayTemplate(
    client,
    { projectId, environmentId, templateId: template.id, serializedConfig },
    callOptions,
  );
  if (workflowId) await waitForRailwayWorkflow(client, { workflowId }, options);

  const beforeIds = new Set(before.map((service) => service.id));
  const added = (await fetchServices()).filter((service) => !beforeIds.has(service.id));
  const [created, ...others] = added;
  if (!created)
    throw new ApiError('provider_failed', 502, null, `${template.name} template added no service`);
  if (others.length > 0)
    throw new ApiError(
      'conflict',
      409,
      null,
      `${template.name} template added ${added.length} services`,
    );
  return renameRailwayService(client, { serviceId: created.id, name: input.name }, callOptions);
};
