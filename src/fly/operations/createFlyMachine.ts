import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { flyMachineSchema } from '../flyMachineSchema.ts';
import { readFlyError } from '../readFlyError.ts';

const serviceSchema = z.object({
  protocol: z.enum(['tcp', 'udp']),
  internal_port: z.number().int().positive(),
  autostart: z.boolean().optional(),
  autostop: z.enum(['off', 'stop', 'suspend']).optional(),
  ports: z.array(z.object({ port: z.number().int(), handlers: z.array(z.string()) })).optional(),
});

const checkSchema = z.object({
  type: z.enum(['http', 'tcp']),
  port: z.number().int().positive(),
  method: z.string().optional(),
  path: z.string().optional(),
  interval: z.string(),
  timeout: z.string(),
});

export const createFlyMachine = makeApiOperation({
  key: 'machines.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'json',
  readError: readFlyError,
  input: z.object({
    appName: z.string().min(1),
    name: z.string().min(1),
    region: z.string().optional(),
    config: z.object({
      image: z.string().min(1),
      env: z.record(z.string(), z.string()).optional(),
      guest: z.object({
        cpu_kind: z.enum(['shared', 'performance']),
        cpus: z.number().int().positive(),
        memory_mb: z.number().int().positive(),
      }),
      mounts: z.array(z.object({ volume: z.string().min(1), path: z.string().min(1) })).optional(),
      auto_destroy: z.boolean().optional(),
      services: z.array(serviceSchema).optional(),
      checks: z.record(z.string(), checkSchema).optional(),
      metadata: z.record(z.string(), z.string()).optional(),
    }),
  }),
  toRequest: ({ appName, name, region, config }) => ({
    path: 'apps/:appName/machines',
    headers: acceptJson,
    method: 'POST',
    params: { appName },
    body: { name, region, config },
  }),
  parse: ({ body }) => flyMachineSchema.parse(body),
});
