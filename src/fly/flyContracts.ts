export type FlyApp = {
  readonly id: string;
  readonly name: string;
  readonly network?: string;
  readonly status?: string;
  readonly machineCount?: number;
  readonly volumeCount?: number;
  readonly organization?: {
    readonly name: string;
    readonly slug: string;
  };
};
