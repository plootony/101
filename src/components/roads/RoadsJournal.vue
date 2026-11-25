<script setup lang="ts">
// Журнал перекрытых проездов: фильтр по статусу, поиск по адресу, сортировка по дате начала.
// Фильтр, поиск и сортировка — на сервере; страницы догружаются при прокрутке таблицы.
import { computed, ref } from 'vue';
import { useRoadFilters, useRoads } from '../../queries/registries';
import { useLoadMore } from '../../composables/useLoadMore';
import { useDebouncedSearch } from '../../composables/useDebouncedSearch';
import { formatDate, formatDateTime, formatTime, orDash } from '../../utils/format';
import { highlight } from '../../utils/highlight';
import FilterDropdown from '../common/FilterDropdown.vue';
import QueryState from '../common/QueryState.vue';

const roadFilters = useRoadFilters();
const statusOptions = computed<[string, string][]>(() => [
  ['all', 'Все'],
  ...(roadFilters.data.value?.statuses ?? []).map(s => [s, s] as [string, string]),
]);
const status = ref('all');
const statusTouched = ref(false);
const { input: searchInput, term: searchTerm, reset: resetSearch, submit: submitSearch, onInput: onSearchInput } = useDebouncedSearch();
const sortDirection = ref<'desc' | 'asc'>('desc');
const searchEl = ref<HTMLInputElement | null>(null);
/** Выбранная касанием запись — подсвечена. */
const selectedId = ref<number | null>(null);

function setStatus(value: string) {
  status.value = value;
  statusTouched.value = true;
}
function resetFilters() {
  status.value = 'all';
  statusTouched.value = false;
  resetSearch();
}
function clearSearch() {
  resetSearch();
  searchEl.value?.focus({ preventScroll: true });
}
function toggleSort() { sortDirection.value = sortDirection.value === 'desc' ? 'asc' : 'desc'; }
function toggleRow(id: number) { selectedId.value = selectedId.value === id ? null : id; }
const hasActiveFilters = computed(() => status.value !== 'all' || Boolean(searchInput.value.trim()));

const list = useRoads(() => ({
  status: status.value === 'all' ? null : status.value,
  search: searchTerm.value,
  sort: sortDirection.value,
}));
const rows = list.items;
const moreEl = ref<HTMLElement | null>(null);
useLoadMore(moreEl, () => list.hasNextPage.value && !list.isFetchingNextPage.value, () => { void list.fetchNextPage(); });

function recordsWord(n: number) {
  const n10 = n % 10, n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return 'запись';
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return 'записи';
  return 'записей';
}

// Высота строки из макета: запись в две строки текста — компактная.
</script>

<template>
  <section class="roads-journal" aria-label="Журнал перекрытых проездов">
    <h2 class="roads-journal__title" tabindex="-1">Журнал перекрытых проездов</h2>
    <div class="roads-journal__filters" role="group" aria-label="Фильтры журнала">
      <FilterDropdown
        class="roads-journal__status-filter"
        name="roads-status"
        label="Статус"
        :options="statusOptions"
        :model-value="status"
        :touched="statusTouched"
        chevron
        @update:model-value="setStatus"
      />
      <button
        class="roads-journal__reset"
        :class="{ 'roads-journal__reset--active': hasActiveFilters }"
        type="button"
        aria-label="Сбросить фильтры и поиск"
        title="Сбросить фильтры и поиск"
        @click="resetFilters"
      >
        <svg class="roads-journal__reset-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" /></svg>
      </button>
      <div class="roads-journal__search">
        <svg class="roads-journal__search-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="7" /><path d="m16 16 5 5" /></svg>
        <input
          ref="searchEl"
          :value="searchInput"
          class="roads-journal__search-input"
          aria-label="Адрес: поиск по адресу перекрытия"
          autocomplete="off"
          enterkeyhint="search"
          placeholder="Адрес"
          spellcheck="false"
          type="search"
          @input="onSearchInput"
          @keydown.enter="submitSearch"
        />
        <button
          v-show="searchInput"
          class="roads-journal__clear"
          type="button"
          aria-label="Очистить поиск по адресу"
          title="Очистить поиск"
          @click="clearSearch"
        >
          <svg class="roads-journal__clear-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" /></svg>
        </button>
      </div>
    </div>
    <div class="roads-journal__scroller" tabindex="0" :aria-label="`Таблица перекрытых проездов, ${list.total.value} ${recordsWord(list.total.value)}, прокрутка`">
      <table class="roads-journal__table" aria-label="Журнал перекрытых проездов" :aria-busy="list.isFetching.value">
        <colgroup>
          <col style="width:56px" /><col style="width:132px" /><col style="width:130px" /><col style="width:104px" />
          <col style="width:300px" /><col style="width:300px" /><col style="width:133px" /><col />
        </colgroup>
        <thead>
          <tr>
            <th class="roads-journal__head-cell" scope="col">№</th>
            <th class="roads-journal__head-cell" scope="col" :aria-sort="sortDirection === 'desc' ? 'descending' : 'ascending'">
              <button
                class="roads-journal__sort"
                type="button"
                :aria-label="`Дата и время начала перекрытия: сортировка по ${sortDirection === 'desc' ? 'убыванию' : 'возрастанию'}`"
                @click="toggleSort"
              >
                <span>Дата и время<br />начала<br />перекрытия</span>
                <svg class="roads-journal__sort-icon" aria-hidden="true" viewBox="0 0 12 18"><path class="roads-journal__sort-arrow roads-journal__sort-arrow--up" d="m2 7 4-4 4 4" /><path class="roads-journal__sort-arrow roads-journal__sort-arrow--down" d="M2 11l4 4 4-4" /></svg>
              </button>
            </th>
            <th class="roads-journal__head-cell" scope="col">Источник</th>
            <th class="roads-journal__head-cell" scope="col">Номер телефона</th>
            <th class="roads-journal__head-cell" scope="col">Адрес перекрытия</th>
            <th class="roads-journal__head-cell" scope="col">Ознакомлены</th>
            <th class="roads-journal__head-cell" scope="col">Статус</th>
            <th class="roads-journal__head-cell" scope="col">Дата и время<br />открытия проезда</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="r in rows"
            :key="r.id"
            class="roads-journal__row"
            tabindex="0"
            :aria-selected="r.id === selectedId"
            @click="toggleRow(r.id)"
            @keydown.enter.space.prevent="toggleRow(r.id)"
          >
            <td class="roads-journal__cell roads-journal__cell--number">{{ r.id }}</td>
            <td class="roads-journal__cell"><span class="roads-journal__start-date">{{ formatDate(r.startedAt) }}</span><br /><span class="roads-journal__start-time">{{ formatTime(r.startedAt) }}</span></td>
            <td class="roads-journal__cell roads-journal__cell--source">{{ r.source }}</td>
            <td class="roads-journal__cell">{{ orDash(r.phone) }}</td>
            <td class="roads-journal__cell">
              <template v-for="(p, i) in highlight(r.address, searchTerm)" :key="i"><mark v-if="p.match" class="roads-journal__match">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template>
            </td>
            <td class="roads-journal__cell">
              <template v-for="(p, i) in r.acknowledged" :key="i"><span class="roads-journal__person">{{ p.name }}</span>, {{ p.role }}<template v-if="i < r.acknowledged.length - 1">; </template></template>
            </td>
            <td class="roads-journal__cell">
              <span class="roads-journal__status"><svg class="roads-journal__status-icon" aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" fill="currentColor" r="7" /><path class="roads-journal__status-mark" d="M8 4.1v4.5m0 2.4v.2" fill="none" stroke-linecap="round" stroke-width="1.9" /></svg>{{ r.status }}</span>
            </td>
            <td class="roads-journal__cell">{{ formatDateTime(r.openingAt) }}</td>
          </tr>
          <tr v-if="!list.data.value"><td class="roads-journal__cell" colspan="8"><QueryState :loading="!list.error.value" :error="list.error.value" @retry="list.refetch()" /></td></tr>
          <tr v-else-if="!rows.length"><td class="roads-journal__cell roads-journal__cell--empty" colspan="8">Ничего не найдено</td></tr>
          <tr v-if="list.hasNextPage.value" ref="moreEl"><td class="roads-journal__cell" colspan="8"><QueryState compact :loading="true" :error="list.isFetchNextPageError.value ? list.error.value : undefined" @retry="list.fetchNextPage()" /></td></tr>
        </tbody>
      </table>
    </div>
    <span class="u-visually-hidden" aria-live="polite">{{ !list.data.value ? '' : list.total.value ? `Найдено записей: ${list.total.value}` : 'Ничего не найдено' }}</span>
  </section>
</template>

<style lang="scss" scoped>
// Заполняет панель вкладки по высоте; прокручивается только таблица.
// Оформление общее для реестров — styles/abstracts/_registry.scss.
.roads-journal {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  color: var(--ink);

  &__title { @include registry-title; }

  &__filters { @include registry-filters; }

  // Корень FilterDropdown: только место в ряду и ширина.
  &__status-filter {
    flex: 0 0 242px;
    width: 242px;
  }

  &__reset { @include registry-icon-button; }
  &__reset-icon { @include registry-icon-button-icon; }

  &__search { @include registry-search; }
  &__search-icon { @include registry-search-icon; }
  &__search-input { @include registry-search-input; }
  &__clear { @include registry-clear; }
  &__clear-icon { @include registry-clear-icon; }

  &__scroller { @include registry-scroller; }

  &__table {
    @include registry-table;
    min-width: 1230px;
  }

  &__head-cell { @include registry-head-cell; }

  &__sort { @include registry-sort; }
  &__sort-icon { @include registry-sort-icon; }

  // Активная стрелка — по направлению сортировки в aria-sort заголовка.
  &__head-cell[aria-sort='ascending'] &__sort-arrow--up,
  &__head-cell[aria-sort='descending'] &__sort-arrow--down { stroke: var(--orange); }

  &__row { @include registry-row('.roads-journal__cell'); }

  &__cell {
    @include registry-cell;

    &--number { @include registry-cell-number; }

    &--source { white-space: nowrap; }

    &--empty { @include registry-cell-empty; }
  }

  &__start-date {
    font-weight: 650;
    white-space: nowrap;
  }

  &__start-time {
    @include registry-secondary;
    white-space: nowrap;
  }

  &__person { font-weight: 650; }

  &__match { @include registry-match; }

  &__status {
    @include registry-pill;
    background: var(--red-94);
    color: var(--red-45);
  }

  &__status-icon { @include registry-pill-icon; }

  &__status-mark { stroke: var(--white); }
}
</style>
