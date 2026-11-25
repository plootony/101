<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue';
import type { ProtectedObject } from '../../api/types';
import { useObjectFilters, useObjects } from '../../queries/registries';
import { useObjectDetail, useObjectWater } from '../../queries/objects';
import { useLoadMore } from '../../composables/useLoadMore';
import { useDebouncedSearch } from '../../composables/useDebouncedSearch';
import { orDash, yesNo } from '../../utils/format';
import { highlight } from '../../utils/highlight';
import QueryState from '../common/QueryState.vue';
import FilterDropdown from '../common/FilterDropdown.vue';
import ObjectModal from './ObjectModal.vue';
import ObjectFullScreen from './ObjectFullScreen.vue';
import ObjectMapDialog from './ObjectMapDialog.vue';

const selectedId = ref<number | null>(null);
const modalObject = ref<ProtectedObject | null>(null);
/** Объект, чьи полные сведения показаны (модалка → полный экран → карта). */
const currentId = ref<number | null>(null);
const detail = useObjectDetail(currentId);
/** Водоисточники вокруг объекта: на всех трёх картах (модалка, полный экран, большая карта).
 *  Запрашиваются, когда пришла полная карточка: без неё карты нет. */
const water = useObjectWater(() => detail.data.value?.id ?? null);
const waterList = computed(() => water.data.value ?? []);
const fullOpen = ref(false);
let focusOrigin: HTMLElement | null = null;

function open(obj: ProtectedObject, event: Event) {
  focusOrigin = event.currentTarget as HTMLElement;
  selectedId.value = obj.id;
  currentId.value = obj.id;
  modalObject.value = obj;
}
function onRowKey(event: KeyboardEvent, obj: ProtectedObject) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  open(obj, event);
}
function restoreFocus() {
  nextTick(() => { if (focusOrigin?.isConnected) focusOrigin.focus({ preventScroll: true }); });
}
function closeModal(refocus = true) {
  modalObject.value = null;
  if (refocus) restoreFocus();
}
function openFull() {
  closeModal(false);
  fullOpen.value = true;
}
function closeFull() {
  fullOpen.value = false;
  restoreFocus();
}

// Большая карта: одна на реестр — открывается и из модального окна, и из полного экрана.
const mapOpen = ref(false);
const mapOrigin = ref<HTMLElement | null>(null);
function openMap(origin: HTMLElement) {
  mapOrigin.value = origin;
  mapOpen.value = true;
}

const columns = ['№', 'Наименование', 'Тип', 'Адрес', 'Состояние', 'С охраной', 'Количество человек', 'Ранг пожара', 'Этажность', 'Газ', 'Электроснабжение'];

// ---- Фильтры, поиск, сортировка (как в реестре выездов) ----
type FilterName = 'state' | 'type' | 'fpo';
const filterNames: FilterName[] = ['state', 'type', 'fpo'];
const filterLabels: Record<FilterName, string> = { state: 'Состояние', type: 'Тип', fpo: 'ФПО' };
const objectFilters = useObjectFilters();
const optionsOf = (values: string[] | undefined): [string, string][] => [['all', 'Все'], ...(values ?? []).map(v => [v, v] as [string, string])];
const filterOptions = computed<Record<FilterName, [string, string][]>>(() => ({
  state: optionsOf(objectFilters.data.value?.states),
  type: optionsOf(objectFilters.data.value?.types),
  fpo: optionsOf(objectFilters.data.value?.fpo),
}));

const filters = reactive<Record<FilterName, string>>({ state: 'all', type: 'all', fpo: 'all' });
const touched = reactive<Record<FilterName, boolean>>({ state: false, type: false, fpo: false });
const { input: searchInput, term: searchTerm, reset: resetSearch, submit: submitSearch, onInput: onSearchInput } = useDebouncedSearch();
/** null — исходный порядок (по №), первое нажатие на заголовок сортирует по возрастанию. */
const sortDirection = ref<'asc' | 'desc' | null>(null);
const searchEl = ref<HTMLInputElement | null>(null);

function setFilter(name: FilterName, value: string) {
  filters[name] = value;
  touched[name] = true;
}
function resetFilters() {
  for (const name of filterNames) { filters[name] = 'all'; touched[name] = false; }
  resetSearch();
}
function clearSearch() {
  resetSearch();
  searchEl.value?.focus({ preventScroll: true });
}

const hasActiveFilters = computed(() => Object.values(filters).some(v => v !== 'all') || Boolean(searchInput.value.trim()));

// Фильтры, поиск и сортировка — на сервере; страницы догружаются при прокрутке таблицы.
// «С охраной» и «Газ» фронт больше не задаёт (кнопку доп. фильтров заменил сброс) — параметры пустые.
const list = useObjects(() => ({
  state: filters.state === 'all' ? null : filters.state,
  type: filters.type === 'all' ? null : filters.type,
  fpo: filters.fpo === 'all' ? null : filters.fpo,
  guarded: null,
  gas: null,
  search: searchTerm.value,
  sort: sortDirection.value,
}));
const rows = list.items;
const moreEl = ref<HTMLElement | null>(null);
useLoadMore(moreEl, () => list.hasNextPage.value && !list.isFetchingNextPage.value, () => { void list.fetchNextPage(); });

function toggleSort() { sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'; }
const ariaSort = computed(() => (sortDirection.value === 'asc' ? 'ascending' : sortDirection.value === 'desc' ? 'descending' : 'none'));
const sortLabel = computed(() => (sortDirection.value
  ? `Наименование: сортировка по ${sortDirection.value === 'asc' ? 'возрастанию' : 'убыванию'}`
  : 'Наименование: сортировать по алфавиту'));
</script>

<template>
  <section class="objects-registry" aria-label="Реестр объектов защиты">
    <h2 class="objects-registry__title" tabindex="-1">Реестр объектов защиты</h2>
    <div class="objects-registry__filters" role="group" aria-label="Фильтры реестра объектов">
      <FilterDropdown
        v-for="name in filterNames"
        :key="name"
        :class="['objects-registry__filter', `objects-registry__filter--${name}`]"
        :name="`objects-${name}`"
        :label="filterLabels[name]"
        :options="filterOptions[name]"
        :model-value="filters[name]"
        :touched="touched[name]"
        chevron
        @update:model-value="v => setFilter(name, v)"
      />
      <button class="objects-registry__reset" :class="{ 'objects-registry__reset--active': hasActiveFilters }" type="button" aria-label="Сбросить фильтры и поиск" title="Сбросить фильтры и поиск" @click="resetFilters">
        <svg class="objects-registry__reset-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" /></svg>
      </button>
      <div class="objects-registry__search">
        <svg class="objects-registry__search-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="7" /><path d="m16 16 5 5" /></svg>
        <input ref="searchEl" :value="searchInput" class="objects-registry__search-input" aria-label="Наименование: поиск" autocomplete="off" enterkeyhint="search" placeholder="Наименование" spellcheck="false" type="search" @input="onSearchInput" @keydown.enter="submitSearch" />
        <button v-show="searchInput" class="objects-registry__clear" type="button" aria-label="Очистить поиск по наименованию" title="Очистить поиск" @click="clearSearch">
          <svg class="objects-registry__clear-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" /></svg>
        </button>
      </div>
    </div>
    <div class="objects-registry__table-scroll" tabindex="0" aria-label="Таблица реестра объектов защиты, прокрутка по горизонтали и вертикали">
      <table class="objects-registry__table" aria-label="Список объектов защиты" :aria-busy="list.isFetching.value">
        <colgroup>
          <col style="width:50px" /><col style="width:250px" /><col style="width:260px" /><col style="width:480px" />
          <col style="width:180px" /><col style="width:105px" /><col style="width:100px" />
          <col style="width:95px" /><col style="width:100px" /><col style="width:75px" /><col style="width:95px" />
        </colgroup>
        <thead>
          <tr>
            <th class="objects-registry__head-cell" scope="col">№</th>
            <th class="objects-registry__head-cell" scope="col" :aria-sort="ariaSort">
              <button class="objects-registry__sort" type="button" :aria-label="sortLabel" @click="toggleSort">
                Наименование
                <svg class="objects-registry__sort-icon" aria-hidden="true" viewBox="0 0 12 15"><path class="objects-registry__sort-arrow objects-registry__sort-arrow--up" d="m3 5 3-3 3 3" /><path class="objects-registry__sort-arrow objects-registry__sort-arrow--down" d="m3 10 3 3 3-3" /></svg>
              </button>
            </th>
            <th class="objects-registry__head-cell" scope="col">Тип</th><th class="objects-registry__head-cell" scope="col">Адрес</th><th class="objects-registry__head-cell" scope="col">Состояние</th>
            <th class="objects-registry__head-cell" scope="col">С охраной<br />(Да/Нет)</th><th class="objects-registry__head-cell" scope="col">Кол-во<br />чел.</th>
            <th class="objects-registry__head-cell" scope="col">Ранг<br />пожара</th><th class="objects-registry__head-cell" scope="col">Этажность</th><th class="objects-registry__head-cell" scope="col">Газ</th><th class="objects-registry__head-cell" scope="col">Эл-во</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="o in rows"
            :key="o.id"
            class="objects-registry__row"
            :aria-selected="o.id === selectedId"
            tabindex="0"
            :aria-label="`Открыть карточку объекта: ${o.name}`"
            @click="open(o, $event)"
            @keydown="onRowKey($event, o)"
          >
            <td class="objects-registry__cell objects-registry__cell--number">{{ o.id }}</td><td class="objects-registry__cell objects-registry__cell--name"><template v-for="(p, i) in highlight(o.name, searchTerm)" :key="i"><mark v-if="p.match" class="objects-registry__match">{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></td><td class="objects-registry__cell">{{ o.type }}</td><td class="objects-registry__cell">{{ o.address }}</td>
            <td class="objects-registry__cell"><span class="objects-registry__state">{{ o.state }}</span></td><td class="objects-registry__cell">{{ yesNo(o.guarded) }}</td><td class="objects-registry__cell">{{ orDash(o.people) }}</td>
            <td class="objects-registry__cell">{{ orDash(o.fireRank) }}</td><td class="objects-registry__cell">{{ orDash(o.floors) }}</td><td class="objects-registry__cell">{{ yesNo(o.gas) }}</td><td class="objects-registry__cell">{{ orDash(o.power) }}</td>
          </tr>
          <tr v-if="!list.data.value">
            <td class="objects-registry__cell" colspan="11"><QueryState :loading="!list.error.value" :error="list.error.value" @retry="list.refetch()" /></td>
          </tr>
          <tr v-else-if="!rows.length">
            <td class="objects-registry__cell objects-registry__cell--empty" colspan="11"><div class="objects-registry__empty">Ничего не найдено</div></td>
          </tr>
          <tr v-if="list.hasNextPage.value" ref="moreEl">
            <td class="objects-registry__cell" colspan="11"><QueryState compact :loading="true" :error="list.isFetchNextPageError.value ? list.error.value : undefined" @retry="list.fetchNextPage()" /></td>
          </tr>
        </tbody>
      </table>
    </div>
    <span class="u-visually-hidden" aria-live="polite">{{ !list.data.value ? '' : list.total.value ? `Найдено объектов: ${list.total.value}` : 'Ничего не найдено' }}</span>

    <ObjectModal
      :object="modalObject"
      :detail="detail.data.value ?? null"
      :detail-error="detail.error.value"
      :columns="columns"
      :water="waterList"
      @close="closeModal()"
      @more="openFull"
      @map="openMap"
      @retry="detail.refetch()"
    />
    <ObjectFullScreen :open="fullOpen" :detail="detail.data.value ?? null" :detail-error="detail.error.value" :water="waterList" @close="closeFull" @map="openMap" @retry="detail.refetch()" />
    <ObjectMapDialog
      v-if="detail.data.value"
      v-model:open="mapOpen"
      :return-focus="mapOrigin"
      :center="detail.data.value.location"
      :object-name="detail.data.value.name"
      :address="detail.data.value.address"
      :water="waterList"
    />
  </section>
</template>

<style lang="scss" scoped>
// Реестр объектов защиты: фильтры, поиск и таблица с прокруткой.
// Оформление общее для реестров — styles/abstracts/_registry.scss.
.objects-registry {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  color: var(--ink);

  &__title { @include registry-title; }

  &__filters { @include registry-filters; }

  // Корень FilterDropdown: только место в ряду и ширина (вид кнопки — у самого FilterDropdown).
  &__filter {
    flex: 0 0 240px;
    width: 240px;

    &--type {
      flex-basis: 246px;
      width: 246px;
    }

    &--fpo {
      flex-basis: 216px;
      width: 216px;
    }
  }

  // Сброс фильтров и поиска — как в реестре выездов и журнале проездов.
  &__reset { @include registry-icon-button; }
  &__reset-icon { @include registry-icon-button-icon; }

  &__search { @include registry-search; }
  &__search-icon { @include registry-search-icon; }
  &__search-input { @include registry-search-input; }
  &__clear { @include registry-clear; }
  &__clear-icon { @include registry-clear-icon; }

  &__table-scroll {
    @include registry-scroller;
    // Для 100cqi у надписи «Ничего не найдено» (ширина видимой области без прокрутки).
    container-type: inline-size;
  }

  // Колонок много: таблица шире экрана и прокручивается по горизонтали.
  &__table {
    @include registry-table;
    width: 1790px;
    min-width: 1790px;
  }

  &__head-cell { @include registry-head-cell; }

  &__sort { @include registry-sort; }
  &__sort-icon { @include registry-sort-icon; }

  // Активная стрелка — по направлению сортировки в aria-sort заголовка.
  &__head-cell[aria-sort='ascending'] &__sort-arrow--up,
  &__head-cell[aria-sort='descending'] &__sort-arrow--down { stroke: var(--orange); }

  &__row { @include registry-row('.objects-registry__cell'); }

  &__cell {
    @include registry-cell;

    // Короткие значения (Да/Нет, числа) — по центру.
    &:nth-child(n + 6) { text-align: center; }

    &--number { @include registry-cell-number; }

    &--name { font-weight: 650; }

    &--empty {
      @include registry-cell-empty;
      padding: 0;
    }
  }

  // Таблица шире области прокрутки: надпись прилипает к левому краю и занимает видимую ширину.
  &__empty {
    position: sticky;
    left: 0;
    width: 100cqi;
    text-align: center;
  }

  &__match { @include registry-match; }

  &__state {
    @include registry-pill;
    background: var(--objects-green-bg);
    color: var(--objects-green);

    &::before {
      content: '';
      width: 8px;
      height: 8px;
      margin: 0 2px;
      border-radius: 50%;
      background: currentColor;
    }
  }
}
</style>
