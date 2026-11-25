<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue';
import type { Trip, TripPeriod, TripStatus } from '../../api/types';
import { useTripFilters, useTrips } from '../../queries/registries';
import { useLoadMore } from '../../composables/useLoadMore';
import { useDebouncedSearch } from '../../composables/useDebouncedSearch';
import { formatDate, formatTime, orDash } from '../../utils/format';
import { highlight } from '../../utils/highlight';
import { tripStatusSvg } from '../map/mapIcons';
import FilterDropdown from '../common/FilterDropdown.vue';
import QueryState from '../common/QueryState.vue';
import TripDetailPanel from './TripDetailPanel.vue';

type FilterName = 'period' | 'unit' | 'status';
const filterLabels: Record<FilterName, string> = { period: 'Период', unit: 'Подразделение', status: 'Статус' };
const tripFilters = useTripFilters();
const filterOptions = computed<Record<FilterName, [string, string][]>>(() => ({
  period: [['all', 'Все'], ['today', 'Сегодня'], ['yesterday', 'Вчера'], ['week', '7 дней']],
  unit: [['all', 'Все'], ...(tripFilters.data.value?.units ?? []).map(u => [u, u] as [string, string])],
  status: [['all', 'Все'], ['В пути', 'В пути'], ['Прибытие', 'Прибытие'], ['Завершено', 'Завершено']],
}));

const filters = reactive<Record<FilterName, string>>({ period: 'all', unit: 'all', status: 'all' });
const touched = reactive<Record<FilterName, boolean>>({ period: false, unit: false, status: false });
const { input: searchInput, term: searchTerm, reset: resetSearch, submit: submitSearch, onInput: onSearchInput } = useDebouncedSearch();
const sortDirection = ref<'desc' | 'asc'>('desc');
const selectedId = ref<number | null>(null);
const detail = ref<{ trip: Trip; origin: HTMLElement } | null>(null);
const searchEl = ref<HTMLInputElement | null>(null);

function setFilter(name: FilterName, value: string) {
  filters[name] = value;
  touched[name] = true;
}
function resetFilters() {
  for (const name of Object.keys(filters) as FilterName[]) { filters[name] = 'all'; touched[name] = false; }
  resetSearch();
}
function clearSearch() {
  resetSearch();
  searchEl.value?.focus({ preventScroll: true });
}

const hasActiveFilters = computed(() => Object.values(filters).some(v => v !== 'all') || Boolean(searchInput.value.trim()));

// Фильтры, поиск и сортировка выполняются на сервере; страницы догружаются при прокрутке.
const list = useTrips(() => ({
  period: filters.period as TripPeriod,
  unit: filters.unit === 'all' ? null : filters.unit,
  status: filters.status === 'all' ? null : filters.status as TripStatus,
  search: searchTerm.value,
  sort: sortDirection.value,
}));
const rows = list.items;
const moreEl = ref<HTMLElement | null>(null);
useLoadMore(moreEl, () => list.hasNextPage.value && !list.isFetchingNextPage.value, () => { void list.fetchNextPage(); });

const statusKind = (s: Trip['status']) => (s === 'Прибытие' ? 'arrival' : s === 'В пути' ? 'enroute' : 'completed');

function toggleSort() { sortDirection.value = sortDirection.value === 'desc' ? 'asc' : 'desc'; }
// Тап по строке (или Enter / пробел) выделяет её и сразу открывает карточку выезда.
function openDetail(trip: Trip, event: Event) {
  selectedId.value = trip.id;
  detail.value = { trip, origin: event.currentTarget as HTMLElement };
}
function onRowKey(event: KeyboardEvent, trip: Trip) {
  const row = event.currentTarget as HTMLElement;
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openDetail(trip, event); }
  else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const sibling = (event.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling) as HTMLElement | null;
    sibling?.focus();
  }
}
function closeDetail() {
  const origin = detail.value?.origin;
  detail.value = null;
  nextTick(() => { if (origin?.isConnected) origin.focus({ preventScroll: true }); });
}
</script>

<template>
  <div class="trips-registry">
    <h2 class="trips-registry__title" tabindex="-1">Реестр выездов</h2>
    <div class="trips-registry__filters" aria-label="Фильтры реестра">
      <FilterDropdown
        v-for="name in (['period', 'unit', 'status'] as FilterName[])"
        :key="name"
        :class="['trips-registry__filter', `trips-registry__filter--${name}`]"
        :name="name"
        :label="filterLabels[name]"
        :options="filterOptions[name]"
        :model-value="filters[name]"
        :touched="touched[name]"
        :chevron="name !== 'period'"
        @update:model-value="v => setFilter(name, v)"
      />
      <button class="trips-registry__reset" :class="{ 'trips-registry__reset--active': hasActiveFilters }" type="button" aria-label="Сбросить фильтры и поиск" title="Сбросить фильтры и поиск" @click="resetFilters">
        <svg class="trips-registry__reset-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" /></svg>
      </button>
      <div class="trips-registry__search">
        <svg class="trips-registry__search-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="7" /><path d="m16 16 5 5" /></svg>
        <input ref="searchEl" :value="searchInput" class="trips-registry__search-input" aria-label="Поиск по адресу" autocomplete="off" enterkeyhint="search" placeholder="Поиск по адресу" spellcheck="false" type="search" @input="onSearchInput" @keydown.enter="submitSearch" />
        <button v-show="searchInput" class="trips-registry__clear" type="button" aria-label="Очистить поиск по адресу" title="Очистить поиск" @click="clearSearch">
          <svg class="trips-registry__clear-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" /></svg>
        </button>
      </div>
    </div>

    <div class="trips-registry__card">
      <table class="trips-registry__table" aria-label="Реестр боевых выездов" :aria-busy="list.isFetching.value">
        <colgroup>
          <col style="width:60px" /><col style="width:158px" /><col style="width:171px" /><col style="width:130px" />
          <col style="width:86px" /><col style="width:132px" /><col style="width:175px" /><col />
        </colgroup>
        <thead>
          <tr>
            <th class="trips-registry__head-cell" scope="col">№</th>
            <th class="trips-registry__head-cell" scope="col" :aria-sort="sortDirection === 'desc' ? 'descending' : 'ascending'">
              <button class="trips-registry__sort" type="button"
                :aria-label="`Дата и время: сортировка по ${sortDirection === 'desc' ? 'убыванию' : 'возрастанию'}`" @click="toggleSort">
                Дата и время
                <svg class="trips-registry__sort-icon" aria-hidden="true" viewBox="0 0 13 16"><path class="trips-registry__sort-arrow trips-registry__sort-arrow--up" d="m3 6 3.5-3.5L10 6" /><path class="trips-registry__sort-arrow trips-registry__sort-arrow--down" d="m3 10 3.5 3.5L10 10" /></svg>
              </button>
            </th>
            <th class="trips-registry__head-cell" scope="col">Статус</th><th class="trips-registry__head-cell" scope="col">Тип события</th><th class="trips-registry__head-cell" scope="col">Ранг</th>
            <th class="trips-registry__head-cell" scope="col">Время ликвидации</th><th class="trips-registry__head-cell" scope="col">ПСЧ</th><th class="trips-registry__head-cell" scope="col">Адрес</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="t in rows"
            :key="t.id"
            class="trips-registry__row"
            tabindex="0"
            :aria-selected="t.id === selectedId"
            :aria-label="`Выезд № ${t.id}, ${t.status}`"
            @click="openDetail(t, $event)"
            @keydown="onRowKey($event, t)"
          >
            <td class="trips-registry__cell trips-registry__cell--number">{{ t.id }}</td>
            <td class="trips-registry__cell trips-registry__cell--date">{{ formatDate(t.startedAt) }} <span class="trips-registry__time">{{ formatTime(t.startedAt) }}</span></td>
            <td class="trips-registry__cell">
              <span class="trips-registry__status" :class="`trips-registry__status--${statusKind(t.status)}`"><span class="trips-registry__status-icon" v-html="tripStatusSvg[t.status]" />{{ t.status }}</span>
            </td>
            <td class="trips-registry__cell">{{ t.type }}</td><td class="trips-registry__cell">{{ orDash(t.rank) }}</td><td class="trips-registry__cell">{{ orDash(t.duration) }}</td><td class="trips-registry__cell">{{ t.unit }}</td>
            <td class="trips-registry__cell trips-registry__cell--address" :title="t.address">
              <template v-for="(p, i) in highlight(t.address, searchTerm)" :key="i"><mark v-if="p.match" class="trips-registry__match">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template>
            </td>
          </tr>
          <tr v-if="!list.data.value"><td class="trips-registry__cell" colspan="8"><QueryState :loading="!list.error.value" :error="list.error.value" @retry="list.refetch()" /></td></tr>
          <tr v-else-if="!rows.length"><td class="trips-registry__cell trips-registry__cell--empty" colspan="8">Ничего не найдено</td></tr>
          <tr v-if="list.hasNextPage.value" ref="moreEl"><td class="trips-registry__cell" colspan="8"><QueryState compact :loading="true" :error="list.isFetchNextPageError.value ? list.error.value : undefined" @retry="list.fetchNextPage()" /></td></tr>
        </tbody>
      </table>
    </div>
    <span class="u-visually-hidden" aria-live="polite">{{ !list.data.value ? '' : list.total.value ? `Найдено записей: ${list.total.value}` : 'Ничего не найдено' }}</span>

    <TripDetailPanel :trip="detail?.trip ?? null" @close="closeDetail" />
  </div>
</template>

<style lang="scss" scoped>
// Оформление общее для реестров — styles/abstracts/_registry.scss.
.trips-registry {
  &__title { @include registry-title; }

  &__filters { @include registry-filters; }

  // Корень FilterDropdown: только место в ряду и ширина.
  &__filter {
    flex: 0 0 auto;

    &--period { width: 242px; }
    &--unit { width: 230px; }
    &--status { width: 226px; }
  }

  &__reset { @include registry-icon-button; }
  &__reset-icon { @include registry-icon-button-icon; }

  &__search { @include registry-search; }
  &__search-icon { @include registry-search-icon; }
  &__search-input { @include registry-search-input; }
  &__clear { @include registry-clear; }
  &__clear-icon { @include registry-clear-icon; }

  // Таблица прокручивается вместе со страницей: шапка липнет к краю области прокрутки.
  &__card { @include registry-card; }

  &__table { @include registry-table; }

  // sticky отсчитывается от внутреннего отступа области прокрутки: без поправки шапка
  // прилипала бы ниже края, и над ней были бы видны строки.
  &__head-cell {
    @include registry-head-cell(calc(var(--workspace-scroll-pad-top, 0px) * -1));
    z-index: 5;
    white-space: nowrap;
  }

  &__sort { @include registry-sort; }
  &__sort-icon { @include registry-sort-icon; }

  // Активная стрелка — по направлению сортировки в aria-sort заголовка.
  &__head-cell[aria-sort='ascending'] &__sort-arrow--up,
  &__head-cell[aria-sort='descending'] &__sort-arrow--down { stroke: var(--orange); }

  &__row { @include registry-row('.trips-registry__cell'); }

  // Записи короткие — в одну строку.
  &__cell {
    @include registry-cell;
    white-space: nowrap;

    &--number { @include registry-cell-number; }

    &--date { font-weight: 650; }

    &--address {
      max-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    &--empty { @include registry-cell-empty; }
  }

  &__time { @include registry-secondary; }

  &__match { @include registry-match; }

  &__status {
    @include registry-pill;
    background: var(--registry-divider);
    color: var(--slate-42);

    &--arrival {
      background: var(--violet-92);
      color: var(--violet-44);
    }

    &--enroute {
      background: var(--slate-94);
      color: var(--blue-45);
    }
  }

  // Обёртка v-html не участвует в раскладке: иконка — прямой flex-элемент плашки.
  &__status-icon {
    display: contents;

    // SVG приходит строкой из mapIcons (v-html), классу до него не дотянуться.
    :deep(svg) { @include registry-pill-icon; }
  }
}
</style>
