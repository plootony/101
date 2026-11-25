<script setup lang="ts">
// Пагинация таблицы: «Записи 1–10 из 37», переход по страницам, размер страницы.
// Страницы считаются с 1; при смене размера возвращаемся на первую.
import { computed, watch } from 'vue';

const props = withDefaults(defineProps<{ total: number; pageSizes?: number[]; label: string }>(), { pageSizes: () => [10, 25, 50] });
const page = defineModel<number>('page', { required: true });
const pageSize = defineModel<number>('pageSize', { required: true });

const pages = computed(() => Math.max(1, Math.ceil(props.total / pageSize.value)));
const range = computed(() => {
  if (!props.total) return 'Записей нет';
  const from = (page.value - 1) * pageSize.value + 1;
  return `Записи ${from}–${Math.min(props.total, page.value * pageSize.value)} из ${props.total}`;
});
// Записей стало меньше (обновились данные) — остаёмся на последней существующей странице.
watch(pages, p => { if (page.value > p) page.value = p; });
function go(to: number) { page.value = Math.min(pages.value, Math.max(1, to)); }
function setSize(event: Event) {
  pageSize.value = Number((event.target as HTMLSelectElement).value);
  page.value = 1;
}
</script>

<template>
  <nav class="table-pagination" :aria-label="`Страницы: ${label}`">
    <span aria-live="polite">{{ range }}</span>
    <div class="table-pagination__controls">
      <button class="table-pagination__arrow" type="button" aria-label="Предыдущая страница" :disabled="page <= 1" @click="go(page - 1)">
        <svg class="table-pagination__arrow-icon" aria-hidden="true" viewBox="0 0 12 20"><path d="M9 3 3 10l6 7" /></svg>
      </button>
      <span class="table-pagination__chip table-pagination__chip--count">{{ page }} из {{ pages }} стр.</span>
      <button class="table-pagination__arrow" type="button" aria-label="Следующая страница" :disabled="page >= pages" @click="go(page + 1)">
        <svg class="table-pagination__arrow-icon" aria-hidden="true" viewBox="0 0 12 20"><path d="m3 3 6 7-6 7" /></svg>
      </button>
    </div>
    <label class="table-pagination__chip table-pagination__chip--size">
      <select class="table-pagination__select" :value="pageSize" aria-label="Строк на странице" @change="setSize">
        <option v-for="s in pageSizes" :key="s" :value="s">{{ s }} строк на стр.</option>
      </select>
      <svg class="table-pagination__size-icon" aria-hidden="true" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5" /></svg>
    </label>
  </nav>
</template>

<style lang="scss" scoped>
.table-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 52px;
  color: var(--mission-subtle);
  font-size: 12px;

  &__controls {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__arrow {
    position: relative;
    display: grid;
    place-items: center;
    width: 25px;
    height: 29px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--muted);

    // Область касания 44 px при прежнем размере стрелки.
    &::before {
      content: '';
      position: absolute;
      inset: -8px -10px;
    }

    &:disabled { color: var(--slate-71); }

    &:not(:disabled) {
      @include pressed { background: var(--mist); }
    }

    &:focus-visible { @include focus-ring(2px, 1px); }
  }

  &__arrow-icon {
    width: 9px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &__chip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 37px;
    border-radius: 10px;
    background: var(--mist);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;

    &--count {
      min-width: 93px;
      padding: 0 10px;
    }

    &--size {
      position: relative;
      gap: 13px;
      padding: 0 11px;

      &:focus-within { @include focus-ring(2px, 1px); }
    }
  }

  // Нативный выбор (на планшете — системный список), без собственного оформления.
  &__select {
    min-height: 37px;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    appearance: none;
    outline: none;
  }

  &__size-icon {
    width: 12px;
    height: 12px;
    fill: none;
    stroke: var(--muted);
    stroke-width: 2;
    pointer-events: none;
  }
}
</style>
