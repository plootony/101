<script setup lang="ts">
// Таблица блока «Реагирование» вместе с рамкой и горизонтальной прокруткой.
// variant: regular — журнал БВ, compact — карточка БВ, objects — «Объекты» (перенос текста, фиксированная раскладка).
// large — развёрнутое окно «Реагирование»: шрифты и отступы крупнее в ~1,33 раза, под размер окна.
// Вид — общий с реестрами (styles/abstracts/_registry.scss).
import type { ReactionTable } from '../../api/types';

export type DataTableVariant = 'regular' | 'compact' | 'objects';

withDefaults(
  defineProps<{ data: ReactionTable; label: string; variant?: DataTableVariant; colWidths?: string[]; large?: boolean }>(),
  { variant: 'regular', colWidths: undefined, large: false },
);
</script>

<template>
  <div class="data-table" :class="[`data-table--${variant}`, { 'data-table--large': large }]">
    <table class="data-table__table" :aria-label="label">
      <colgroup v-if="colWidths"><col v-for="(w, i) in colWidths" :key="i" :style="{ width: w }" /><col /></colgroup>
      <thead><tr><th v-for="c in data.columns" :key="c" class="data-table__head-cell" scope="col">{{ c }}</th></tr></thead>
      <tbody><tr v-for="(row, i) in data.rows" :key="i" class="data-table__row"><td v-for="(cell, j) in row" :key="j" class="data-table__cell">{{ cell }}</td></tr></tbody>
    </table>
  </div>
</template>

<style lang="scss" scoped>
.data-table {
  @include registry-frame;
  width: 100%;
  max-width: 100%;

  // Строчные таблицы: каждая ячейка в одну строку, широкая таблица прокручивается по горизонтали.
  &--regular,
  &--compact { overflow-x: auto; }

  // «Объекты»: текст переносится, ширина фиксирована.
  &--objects { overflow: hidden; }

  &__table { @include registry-table; }

  &--regular &__table,
  &--compact &__table {
    min-width: 560px;
    table-layout: auto;
  }

  &__head-cell { @include registry-head-cell($sticky: false, $center-first: false); }

  &__row { @include registry-row-static('.data-table__cell'); }

  &__cell { @include registry-cell; }

  &--regular &__head-cell,
  &--compact &__head-cell,
  &--regular &__cell,
  &--compact &__cell { white-space: nowrap; }

  // Карточка выезда: места мало — строки ниже, вид тот же.
  &--compact &__head-cell { height: 36px; }

  &--compact &__cell {
    height: 38px;
    padding-top: 6px;
    padding-bottom: 6px;
  }

  &--objects &__cell {
    vertical-align: top;
    overflow-wrap: anywhere;

    // Первая колонка — название, без переноса.
    &:first-child {
      font-weight: 650;
      white-space: nowrap;
    }
  }

  // Развёрнутое окно: всё пропорционально крупнее (12 → 16 px, 13 → 17 px).
  &--large &__head-cell {
    height: 58px;
    padding: 8px 13px;
    font-size: 16px;
  }

  &--large &__cell {
    height: 58px;
    padding: 11px 13px;
    font-size: 17px;
  }
}
</style>
