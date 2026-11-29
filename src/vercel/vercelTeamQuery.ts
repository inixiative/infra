export const vercelTeamQuery = (teamId: string | undefined): Record<string, string> =>
  teamId ? { teamId } : {};
