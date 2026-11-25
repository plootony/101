// Ключи запросов vue-query. Все ключи сессии начинаются с одного префикса: выход очищает кэш целиком.
import type { ObjectQuery, PageParams, RoadQuery, TripQuery } from '../api/types';

type ListQuery<Q> = Omit<Q, keyof PageParams>;

export const queryKeys = {
  me: ['me'] as const,
  state: ['me', 'state'] as const,
  incident: (id: string) => ['incidents', id] as const,
  incidentEvents: (id: string) => ['incidents', id, 'events'] as const,
  incidentDispatchLog: (id: string) => ['incidents', id, 'dispatch-log'] as const,
  incidentReaction: (id: string) => ['incidents', id, 'reaction'] as const,
  incidentWater: (id: string, radiusM: number) => ['incidents', id, 'water-sources', radiusM] as const,
  waterArea: ['water-area'] as const,
  trips: (q: ListQuery<TripQuery>) => ['trips', q] as const,
  tripFilters: ['trips', 'filters'] as const,
  roads: (q: ListQuery<RoadQuery>) => ['roads', q] as const,
  roadFilters: ['roads', 'filters'] as const,
  objects: (q: ListQuery<ObjectQuery>) => ['objects', q] as const,
  objectFilters: ['objects', 'filters'] as const,
  object: (id: number) => ['objects', 'detail', id] as const,
  objectContacts: (id: number, page: PageParams) => ['objects', 'detail', id, 'contacts', page] as const,
  objectPeople: (id: number, page: PageParams) => ['objects', 'detail', id, 'people', page] as const,
  objectFires: (id: number, page: PageParams) => ['objects', 'detail', id, 'fires', page] as const,
  objectAttachments: (id: number) => ['objects', 'detail', id, 'attachments'] as const,
  objectWater: (id: number, radiusM: number) => ['objects', 'detail', id, 'water-sources', radiusM] as const,
};
