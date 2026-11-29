import { afterAll, beforeEach, describe, expect, it } from 'bun:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  FIRECRACKER_DEFAULT_BASE_URL,
  firecrackerInfrastructureResourceServices as firecracker,
  firecrackerOperations,
  makeUnixSocketSend,
} from '../src/index.ts';

type VmState = {
  id: string;
  state: 'Not started' | 'Running' | 'Paused';
  vmm_version: string;
  machineConfig?: Record<string, unknown>;
  bootSource?: Record<string, unknown>;
  drives: Record<string, Record<string, unknown>>;
  networkInterfaces: Record<string, Record<string, unknown>>;
  snapshots: Array<Record<string, unknown>>;
  snapshotLoads: Array<Record<string, unknown>>;
  actions: string[];
  calls: string[];
};

const createVmState = (): VmState => ({
  id: 'fc-vm-1',
  state: 'Not started',
  vmm_version: '1.10.0',
  drives: {},
  networkInterfaces: {},
  snapshots: [],
  snapshotLoads: [],
  actions: [],
  calls: [],
});

const handleFirecrackerRequest = async (vm: VmState, request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const path = url.pathname;
  const body =
    request.method === 'PUT' || request.method === 'PATCH'
      ? ((await request.json().catch(() => ({}))) as Record<string, unknown>)
      : undefined;
  vm.calls.push(`${request.method} ${path}`);

  if (request.method === 'GET' && path === '/') {
    return Response.json({
      id: vm.id,
      state: vm.state,
      vmm_version: vm.vmm_version,
      app_name: 'Firecracker',
    });
  }
  if (request.method === 'PUT' && path === '/machine-config') {
    vm.machineConfig = body;
    return new Response(null, { status: 204 });
  }
  if (request.method === 'PUT' && path === '/boot-source') {
    vm.bootSource = body;
    return new Response(null, { status: 204 });
  }
  if (request.method === 'PUT' && path.startsWith('/drives/')) {
    const driveId = path.slice('/drives/'.length);
    vm.drives[driveId] = body ?? {};
    return new Response(null, { status: 204 });
  }
  if (request.method === 'PUT' && path.startsWith('/network-interfaces/')) {
    const ifaceId = path.slice('/network-interfaces/'.length);
    vm.networkInterfaces[ifaceId] = body ?? {};
    return new Response(null, { status: 204 });
  }
  if (request.method === 'PUT' && path === '/actions') {
    const actionType = String(body?.action_type ?? '');
    vm.actions.push(actionType);
    if (actionType === 'InstanceStart') vm.state = 'Running';
    if (actionType === 'SendCtrlAltDel') vm.state = 'Not started';
    return new Response(null, { status: 204 });
  }
  if (request.method === 'PATCH' && path === '/vm') {
    if (body?.state === 'Paused') vm.state = 'Paused';
    if (body?.state === 'Resumed') vm.state = 'Running';
    return new Response(null, { status: 204 });
  }
  if (request.method === 'PUT' && path === '/snapshot/create') {
    vm.snapshots.push(body ?? {});
    return new Response(null, { status: 204 });
  }
  if (request.method === 'PUT' && path === '/snapshot/load') {
    vm.snapshotLoads.push(body ?? {});
    if (body?.resume_vm) vm.state = 'Running';
    return new Response(null, { status: 204 });
  }
  return Response.json({ fault_message: 'not found' }, { status: 404 });
};

let httpVm = createVmState();
const httpClient = {
  baseUrl: 'http://firecracker.test',
  send: (request: Request) => handleFirecrackerRequest(httpVm, request),
};

let unixVm = createVmState();
const unixSocketPath = join(tmpdir(), `inixiative-infra-fc-${process.pid}.sock`);
const unixServer = Bun.serve({
  unix: unixSocketPath,
  fetch: (request) => handleFirecrackerRequest(unixVm, request),
});

afterAll(() => {
  unixServer.stop(true);
});

describe('firecrackerInfrastructureResourceServices', () => {
  beforeEach(() => {
    httpVm = createVmState();
    unixVm = createVmState();
  });

  it('configures microVM with track_dirty_pages, snapshots, loads snapshot, checks unmetered usage, and state-guards destroy', async () => {
    const handle = await firecracker.provisionInfrastructureResource(httpClient, {
      spec: {
        name: 'worker-fc-1',
        image: '/var/lib/firecracker/rootfs.ext4',
        memoryMb: 1536,
        vcpus: 2,
        trackDirtyPages: true,
        kernelImagePath: '/var/lib/firecracker/vmlinux-6.1',
        volume: {
          name: 'workspace',
          mountPath: '/workspace',
          hostPath: '/var/lib/firecracker/work.ext4',
        },
        networkInterface: { ifaceId: 'eth0', hostDevName: 'tap0', guestMac: 'AA:FC:00:00:00:01' },
        snapshotPath: '/snapshots/fc-vm-1.snap',
        memFilePath: '/snapshots/fc-vm-1.mem',
      },
    });

    expect(handle.externalId).toBe('fc-vm-1');
    expect(httpVm.machineConfig).toMatchObject({ track_dirty_pages: true });
    expect(httpVm.drives.workspace).toMatchObject({
      path_on_host: '/var/lib/firecracker/work.ext4',
    });
    expect(httpVm.calls).toEqual([
      'PUT /machine-config',
      'PUT /boot-source',
      'PUT /drives/rootfs',
      'PUT /drives/workspace',
      'PUT /network-interfaces/eth0',
      'PUT /actions',
      'GET /',
    ]);

    const suspendedHandle = await firecracker.suspendInfrastructureResource(httpClient, handle);
    expect(suspendedHandle.snapshotPath).toBe('/snapshots/fc-vm-1.snap');
    expect(httpVm.snapshots).toHaveLength(1);

    await firecracker.destroyInfrastructureResource(httpClient, suspendedHandle);
    expect(httpVm.actions).not.toContain('SendCtrlAltDel');

    await firecracker.wakeInfrastructureResource(httpClient, suspendedHandle);
    expect((await firecracker.fetchInfrastructureResourceStatus(httpClient, handle)).state).toBe(
      'running',
    );

    httpVm.state = 'Not started';
    await firecracker.wakeInfrastructureResource(httpClient, suspendedHandle);
    expect(httpVm.snapshotLoads[0]).toMatchObject({ track_dirty_pages: true, resume_vm: true });
    expect(httpVm.snapshotLoads[0]).not.toHaveProperty('enable_diff_snapshots');

    const usage = await firecracker.fetchInfrastructureResourceUsage(httpClient, handle);
    expect(usage).toMatchObject({ activeSeconds: 0, suspendedSeconds: 0, metered: false });

    expect(await firecracker.fetchInfrastructureResources(httpClient, {})).toEqual([
      expect.objectContaining({ provider: 'firecracker', externalId: 'fc-vm-1', state: 'running' }),
    ]);

    await firecracker.destroyInfrastructureResource(httpClient, handle);
    expect(httpVm.actions).toContain('SendCtrlAltDel');
    expect((await firecracker.fetchInfrastructureResourceStatus(httpClient, handle)).state).toBe(
      'stopped',
    );
  });

  it('rejects path traversal IDs, rootfs volume clobbering, missing hostPath, and egressAllowlist before any request', async () => {
    const spec = { image: '/images/rootfs.ext4', memoryMb: 1024, vcpus: 1 };
    const refused = [
      { ...spec, name: '../escape' },
      {
        ...spec,
        name: 'clobber-rootfs',
        volume: { name: 'rootfs', mountPath: '/d', hostPath: '/x' },
      },
      { ...spec, name: 'missing-hostpath', volume: { name: 'data', mountPath: '/data' } },
      { ...spec, name: 'bad-iface', networkInterface: { ifaceId: 'a/b', hostDevName: 'tap0' } },
      { ...spec, name: 'egress-blocked', egressAllowlist: ['api.example.com'] },
    ];
    for (const each of refused) {
      await expect(
        firecracker.provisionInfrastructureResource(httpClient, { spec: each }),
      ).rejects.toMatchObject({ code: 'invalid_request' });
    }
    await expect(
      firecracker.suspendInfrastructureResource(httpClient, {
        provider: 'firecracker',
        externalId: 'bad/id',
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    await expect(
      firecrackerOperations['drives.set'](httpClient, {
        drive_id: '..',
        path_on_host: '/x',
        is_root_device: false,
        is_read_only: false,
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    expect(httpVm.calls).toEqual([]);
  });

  it('communicates directly over a Unix domain socket', async () => {
    const unixClient = {
      baseUrl: FIRECRACKER_DEFAULT_BASE_URL,
      send: makeUnixSocketSend(unixSocketPath),
    };
    const handle = await firecracker.provisionInfrastructureResource(unixClient, {
      spec: { name: 'unix-fc-vm', image: '/images/rootfs.ext4', memoryMb: 1024, vcpus: 1 },
    });
    expect(handle.provider).toBe('firecracker');
    expect(unixVm.state).toBe('Running');

    await firecracker.suspendInfrastructureResource(unixClient, handle);
    expect(unixVm.state).toBe('Paused');
  });
});
