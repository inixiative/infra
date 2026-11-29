import { node } from '@inixiative/config/tsup';

export default node({
  entry: [
    'src/index.ts',
    'src/railway/index.ts',
    'src/render/index.ts',
    'src/fly/index.ts',
    'src/firecracker/index.ts',
    'src/lifecycle/index.ts',
    'src/vercel/index.ts',
    'src/planetscale/index.ts',
    'src/cloudflare/index.ts',
    'src/infisical/index.ts',
    'src/resend/index.ts',
    'src/providers/index.ts',
  ],
  splitting: true,
  minify: true,
  treeshake: true,
  platform: 'node',
});
