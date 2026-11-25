import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { api } from '../api';
import { OBJECT_WATER_RADIUS_M } from '../config/map';
import type { Page, PageParams } from '../api/types';
import { queryKeys } from './keys';

type Id = MaybeRefOrGetter<number | null>;

export function useObjectDetail(id: Id) {
  return useQuery({
    queryKey: computed(() => queryKeys.object(toValue(id) ?? 0)),
    queryFn: ({ signal }) => api().objects.get(toValue(id)!, signal),
    enabled: computed(() => toValue(id) !== null),
  });
}

function usePagedSublist<T>(
  id: Id, page: MaybeRefOrGetter<PageParams>,
  key: (id: number, page: PageParams) => readonly unknown[],
  fetch: (id: number, page: PageParams, signal: AbortSignal) => Promise<Page<T>>,
) {
  return useQuery({
    queryKey: computed(() => key(toValue(id) ?? 0, toValue(page))),
    queryFn: ({ signal }) => fetch(toValue(id)!, toValue(page), signal),
    enabled: computed(() => toValue(id) !== null),
    placeholderData: keepPreviousData,
  });
}

export const useObjectContacts = (id: Id, page: MaybeRefOrGetter<PageParams>) =>
  usePagedSublist(id, page, queryKeys.objectContacts, (i, p, s) => api().objects.contacts(i, p, s));
export const useObjectPeople = (id: Id, page: MaybeRefOrGetter<PageParams>) =>
  usePagedSublist(id, page, queryKeys.objectPeople, (i, p, s) => api().objects.people(i, p, s));
export const useObjectFires = (id: Id, page: MaybeRefOrGetter<PageParams>) =>
  usePagedSublist(id, page, queryKeys.objectFires, (i, p, s) => api().objects.fires(i, p, s));

export function useObjectAttachments(id: Id) {
  return useQuery({
    queryKey: computed(() => queryKeys.objectAttachments(toValue(id) ?? 0)),
    queryFn: ({ signal }) => api().objects.attachments(toValue(id)!, signal),
    enabled: computed(() => toValue(id) !== null),
  });
}

/** Водоисточники вокруг объекта (карта в карточке). */
export function useObjectWater(id: Id) {
  return useQuery({
    queryKey: computed(() => queryKeys.objectWater(toValue(id) ?? 0, OBJECT_WATER_RADIUS_M)),
    queryFn: ({ signal }) => api().objects.waterSources(toValue(id)!, OBJECT_WATER_RADIUS_M, signal),
    enabled: computed(() => toValue(id) !== null),
  });
}
