import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { assertNoEgressAllowlist } from '../../core/assertNoEgressAllowlist.ts';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceSpec,
} from '../../core/contracts.ts';
import { firecrackerId } from '../firecrackerId.ts';
import { fetchFirecrackerInstance } from '../operations/fetchFirecrackerInstance.ts';
import { runFirecrackerAction } from '../operations/runFirecrackerAction.ts';
import { setFirecrackerBootSource } from '../operations/setFirecrackerBootSource.ts';
import { setFirecrackerDrive } from '../operations/setFirecrackerDrive.ts';
import { setFirecrackerMachineConfig } from '../operations/setFirecrackerMachineConfig.ts';
import { setFirecrackerNetworkInterface } from '../operations/setFirecrackerNetworkInterface.ts';

const defaultKernelImagePath = '/var/lib/firecracker/vmlinux';
const defaultBootArgs = 'console=ttyS0 reboot=k panic=1 pci=off';

const assertProvisionable = (spec: InfrastructureResourceSpec) => {
  assertNoEgressAllowlist(spec.egressAllowlist);
  firecrackerId(spec.name);
  if (spec.networkInterface) firecrackerId(spec.networkInterface.ifaceId);
  if (!spec.volume) return;
  firecrackerId(spec.volume.name);
  if (spec.volume.name === 'rootfs' || !spec.volume.hostPath)
    throw new ApiError('invalid_request', 400);
};

export const provisionFirecrackerInfrastructureResource = async (
  client: ApiClient,
  { spec }: { readonly spec: InfrastructureResourceSpec },
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  assertProvisionable(spec);
  const trackDirtyPages = spec.trackDirtyPages ?? false;
  await setFirecrackerMachineConfig(
    client,
    {
      vcpu_count: spec.vcpus,
      mem_size_mib: spec.memoryMb,
      smt: false,
      track_dirty_pages: trackDirtyPages,
    },
    options,
  );
  await setFirecrackerBootSource(
    client,
    {
      kernel_image_path: spec.kernelImagePath ?? defaultKernelImagePath,
      boot_args: spec.bootArgs ?? defaultBootArgs,
    },
    options,
  );
  await setFirecrackerDrive(
    client,
    { drive_id: 'rootfs', path_on_host: spec.image, is_root_device: true, is_read_only: false },
    options,
  );
  if (spec.volume?.hostPath)
    await setFirecrackerDrive(
      client,
      {
        drive_id: spec.volume.name,
        path_on_host: spec.volume.hostPath,
        is_root_device: false,
        is_read_only: false,
      },
      options,
    );
  if (spec.networkInterface)
    await setFirecrackerNetworkInterface(
      client,
      {
        iface_id: spec.networkInterface.ifaceId,
        host_dev_name: spec.networkInterface.hostDevName,
        guest_mac: spec.networkInterface.guestMac,
      },
      options,
    );
  await runFirecrackerAction(client, { action_type: 'InstanceStart' }, options);
  const instance = await fetchFirecrackerInstance(client, {}, options);
  return {
    provider: 'firecracker',
    externalId: firecrackerId(instance.id || spec.name),
    name: spec.name,
    region: spec.region,
    memoryMb: spec.memoryMb,
    vcpus: spec.vcpus,
    snapshotPath: spec.snapshotPath,
    memFilePath: spec.memFilePath,
    metadata: { vmmVersion: instance.vmm_version, trackDirtyPages: String(trackDirtyPages) },
  };
};
