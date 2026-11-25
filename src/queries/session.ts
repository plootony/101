import { computed } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { api } from '../api';
import { useSessionStore } from '../stores/session';
import { queryKeys } from './keys';

/** Как часто спрашиваем у бэкенда режим (появился ли выезд). */
const STATE_POLL_MS = 15_000;

export const sessionStateQuery = {
  queryKey: queryKeys.state,
  queryFn: ({ signal }: { signal: AbortSignal }) => api().session.state(signal),
};

/** Режим и активный выезд; пока пользователь в системе — опрашивается. */
export function useSessionState() {
  const session = useSessionStore();
  return useQuery({
    ...sessionStateQuery,
    enabled: computed(() => session.status === 'authenticated'),
    refetchInterval: STATE_POLL_MS,
  });
}

/** id активного выезда (или null). */
export function useActiveIncidentId() {
  const { data } = useSessionState();
  return computed(() => data.value?.incidentId ?? null);
}
