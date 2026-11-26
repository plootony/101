// Реализация контракта поверх REST-API бэкенда. Адреса и форматы — docs/API.md.
import type { Api } from './contract';
import { request } from './http';
import type {
  CurrentUser, Incident, IncidentEvent, IncidentReaction, ObjectAttachment, ObjectContact, ObjectDetail,
  ObjectFilters, ObjectFire, ObjectPeopleCheck, Page, ProtectedObject, RoadClosure, RoadFilters,
  SessionState, Trip, TripFilters, WaterArea, WaterObject,
} from './types';

export const httpApi: Api = {
  session: {
    me: signal => request<CurrentUser>('/me', { signal }),
    state: signal => request<SessionState>('/me/state', { signal }),
  },
  incidents: {
    get: (id, signal) => request<Incident>(`/incidents/${encodeURIComponent(id)}`, { signal }),
    events: (id, signal) => request<IncidentEvent[]>(`/incidents/${encodeURIComponent(id)}/events`, { signal }),
    dispatchLog: (id, signal) => request<IncidentEvent[]>(`/incidents/${encodeURIComponent(id)}/dispatch-log`, { signal }),
    reaction: (id, signal) => request<IncidentReaction>(`/incidents/${encodeURIComponent(id)}/reaction`, { signal }),
    waterSources: (id, radiusM, signal) =>
      request<WaterObject[]>(`/incidents/${encodeURIComponent(id)}/water-sources`, { query: { radius: radiusM }, signal }),
  },
  water: {
    area: signal => request<WaterArea>('/water-sources', { signal }),
  },
  trips: {
    list: (q, signal) => request<Page<Trip>>('/trips', { query: { ...q }, signal }),
    filters: signal => request<TripFilters>('/trips/filters', { signal }),
  },
  roads: {
    list: (q, signal) => request<Page<RoadClosure>>('/road-closures', { query: { ...q }, signal }),
    filters: signal => request<RoadFilters>('/road-closures/filters', { signal }),
  },
  objects: {
    list: (q, signal) => request<Page<ProtectedObject>>('/objects', { query: { ...q }, signal }),
    filters: signal => request<ObjectFilters>('/objects/filters', { signal }),
    get: (id, signal) => request<ObjectDetail>(`/objects/${id}`, { signal }),
    contacts: (id, page, signal) => request<Page<ObjectContact>>(`/objects/${id}/contacts`, { query: { ...page }, signal }),
    people: (id, page, signal) => request<Page<ObjectPeopleCheck>>(`/objects/${id}/people-checks`, { query: { ...page }, signal }),
    fires: (id, page, signal) => request<Page<ObjectFire>>(`/objects/${id}/fires`, { query: { ...page }, signal }),
    attachments: (id, signal) => request<ObjectAttachment[]>(`/objects/${id}/attachments`, { signal }),
    waterSources: (id, radiusM, signal) =>
      request<WaterObject[]>(`/objects/${id}/water-sources`, { query: { radius: radiusM }, signal }),
  },
};
