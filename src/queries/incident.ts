import { computed, type Ref } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { api } from '../api';
import { MISSION_SEARCH_RADIUS_M } from '../config/map';
import { queryKeys } from './keys';
import { useActiveIncidentId } from './session';

/** Карточка выезда обновляется чаще остальных данных. */
const INCIDENT_POLL_MS = 15_000;

function byIncident<T>(id: Ref<string | null>, key: (id: string) => readonly unknown[], fetch: (id: string, signal: AbortSignal) => Promise<T>, poll = false) {
  return useQuery({
    queryKey: computed(() => key(id.value ?? '')),
    queryFn: ({ signal }) => fetch(id.value!, signal),
    enabled: computed(() => Boolean(id.value)),
    refetchInterval: poll ? INCIDENT_POLL_MS : false,
  });
}

/** Активный выезд и его данные. Все запросы зависят от id из состояния сессии. */
export function useActiveIncident() {
  const id = useActiveIncidentId();
  return byIncident(id, queryKeys.incident, (i, s) => api().incidents.get(i, s), true);
}
export function useIncidentEvents() {
  const id = useActiveIncidentId();
  return byIncident(id, queryKeys.incidentEvents, (i, s) => api().incidents.events(i, s), true);
}
export function useIncidentDispatchLog() {
  const id = useActiveIncidentId();
  return byIncident(id, queryKeys.incidentDispatchLog, (i, s) => api().incidents.dispatchLog(i, s), true);
}
export function useIncidentReaction() {
  const id = useActiveIncidentId();
  return byIncident(id, queryKeys.incidentReaction, (i, s) => api().incidents.reaction(i, s), true);
}
export function useIncidentWater() {
  const id = useActiveIncidentId();
  return byIncident(id, i => queryKeys.incidentWater(i, MISSION_SEARCH_RADIUS_M),
    (i, s) => api().incidents.waterSources(i, MISSION_SEARCH_RADIUS_M, s));
}
