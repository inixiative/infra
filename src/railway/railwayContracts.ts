export type RailwayNamedResource = { readonly id: string; readonly name: string };

export type RailwayProjectSummary = RailwayNamedResource & {
  readonly environments: readonly RailwayNamedResource[];
};

export type RailwayServiceInstanceInfo = {
  readonly latestDeployment: { readonly id?: string; readonly status: string } | null;
  readonly domains: readonly string[];
  readonly sourceRepo?: string | null;
};

export type RailwayServiceInstanceUpdateInput = {
  readonly source?: { readonly image?: string; readonly repo?: string };
  readonly healthcheckPath?: string;
  readonly rootDirectory?: string;
  readonly buildCommand?: string;
  readonly startCommand?: string;
  readonly sleepApplication?: boolean;
};

export type RailwayBucketCredentials = {
  readonly bucket: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly region: string;
  readonly endpoint: string;
  readonly urlStyle: string;
};
