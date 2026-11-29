import type { ApiErrorReading } from '@inixiative/api-client/http';
import { vercelErrorSchema } from './vercelErrorSchema.ts';

const isGithubNotInstalled = ({
  code,
  message = '',
  action,
}: {
  code?: string;
  message?: string;
  action?: string;
}) =>
  action === 'Install GitHub App' ||
  code === 'repo_not_found' ||
  message.toLowerCase().includes('install') ||
  message.toLowerCase().includes('integration');

// why: Vercel says the GitHub App is missing or a login connection is needed only in `action`, `code` or the message (vercel/vercel packages/cli/src/util/git/connect-git-provider.ts).
export const readVercelRepositoryLinkError = (body: unknown): ApiErrorReading => {
  const parsed = vercelErrorSchema.safeParse(body);
  if (!parsed.success) return null;
  const { error } = parsed.data;
  if (isGithubNotInstalled(error)) return { code: 'github_not_installed', detail: error.message };
  if (error.message?.toLowerCase().includes('login connection'))
    return { code: 'github_login_connection_required', detail: error.message };
  return { detail: error.message };
};
