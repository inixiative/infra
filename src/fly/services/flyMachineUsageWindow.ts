type FlyMachineEvent = { readonly status: string; readonly timestamp: number };

export const flyMachineUsageWindow = (
  events: readonly FlyMachineEvent[],
  currentState: string,
  nowMs: number,
) => {
  if (events.length === 0) {
    return {
      activeSeconds: 0,
      suspendedSeconds: 0,
      metered: false,
      windowStartMs: nowMs,
      windowEndMs: nowMs,
    };
  }
  const ordered = [...events].sort((left, right) => left.timestamp - right.timestamp);
  const totals = { started: 0, suspended: 0 };
  ordered.forEach((event, index) => {
    const next = ordered[index + 1];
    // why: the open interval after the last event counts only when that event matches the machine's state now.
    if (!next && event.status !== currentState) return;
    const durationMs = Math.max(0, (next?.timestamp ?? nowMs) - event.timestamp);
    if (event.status === 'started' || event.status === 'suspended') {
      totals[event.status] += durationMs;
    }
  });
  const first = ordered[0]?.timestamp ?? nowMs;
  const last = ordered.at(-1)?.timestamp ?? nowMs;
  return {
    activeSeconds: Math.round(totals.started / 1000),
    suspendedSeconds: Math.round(totals.suspended / 1000),
    metered: true,
    windowStartMs: first,
    windowEndMs: Math.max(nowMs, last),
  };
};
