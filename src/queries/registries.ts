import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/vue-query';
import { api } from '../api';
import type { ObjectQuery, Page, PageParams, RoadQuery, TripQuery } from '../api/types';
import { queryKeys } from './keys';

/** Размер страницы реестров: следующая догружается при прокрутке к концу таблицы. */
const REGISTRY_PAGE_SIZE = 50;

type ListQuery<Q> = Omit<Q, keyof PageParams>;

function useRegistry<Q, T>(
  filters: MaybeRefOrGetter<ListQuery<Q>>,
  key: (q: ListQuery<Q>) => readonly unknown[],
  fetch: (q: Q, signal: AbortSignal) => Promise<Page<T>>,
) {
  const query = useInfiniteQuery({
    queryKey: computed(() => key(toValue(filters))),
    queryFn: ({ pageParam, signal }) => fetch({ ...toValue(filters), page: pageParam, pageSize: REGISTRY_PAGE_SIZE } as Q, signal),
    initialPageParam: 1,
    getNextPageParam: last => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    // При смене фильтра таблица не пустеет, пока не придёт новый ответ.
    placeholderData: keepPreviousData,
  });
  const items = computed(() => query.data.value?.pages.flatMap(p => p.items) ?? []);
  const total = computed(() => query.data.value?.pages[0]?.total ?? 0);
  return { ...query, items, total };
}

export const useTrips = (filters: MaybeRefOrGetter<ListQuery<TripQuery>>) =>
  useRegistry(filters, queryKeys.trips, (q, s) => api().trips.list(q, s));
export const useRoads = (filters: MaybeRefOrGetter<ListQuery<RoadQuery>>) =>
  useRegistry(filters, queryKeys.roads, (q, s) => api().roads.list(q, s));
export const useObjects = (filters: MaybeRefOrGetter<ListQuery<ObjectQuery>>) =>
  useRegistry(filters, queryKeys.objects, (q, s) => api().objects.list(q, s));

/** Справочники фильтров меняются редко. */
const FILTERS_STALE_MS = 10 * 60_000;
export const useTripFilters = () => useQuery({ queryKey: queryKeys.tripFilters, queryFn: ({ signal }) => api().trips.filters(signal), staleTime: FILTERS_STALE_MS });
export const useRoadFilters = () => useQuery({ queryKey: queryKeys.roadFilters, queryFn: ({ signal }) => api().roads.filters(signal), staleTime: FILTERS_STALE_MS });
export const useObjectFilters = () => useQuery({ queryKey: queryKeys.objectFilters, queryFn: ({ signal }) => api().objects.filters(signal), staleTime: FILTERS_STALE_MS });

export const useWaterArea = () => useQuery({ queryKey: queryKeys.waterArea, queryFn: ({ signal }) => api().water.area(signal) });
