<script setup lang="ts">
// Список событий пункта связи: время и дата, заголовок, подробность.
// feed — компактная лента на карточке выезда, full — полный журнал в диалоге.
import type { IncidentEvent } from '../../api/types';
import { formatDate, formatTime } from '../../utils/format';

withDefaults(defineProps<{ events: IncidentEvent[]; variant?: 'feed' | 'full' }>(), { variant: 'feed' });
</script>

<template>
  <ol class="event-list" :class="`event-list--${variant}`">
    <li v-for="(e, i) in events" :key="i" class="event-list__item">
      <time class="event-list__when" :datetime="e.at"><span class="event-list__time">{{ formatTime(e.at) }}</span><span class="event-list__date">{{ formatDate(e.at) }}</span></time>
      <div><strong class="event-list__name">{{ e.title }}</strong><span class="event-list__detail">{{ e.detail }}</span></div>
    </li>
  </ol>
</template>

<style lang="scss" scoped>
.event-list {
  margin: 0;
  padding: 0;
  list-style: none;

  &__item {
    display: grid;
    grid-template-columns: 60px minmax(0, 1fr);
    align-items: center;
    column-gap: 10px;
    min-height: 43px;
    padding: 5px 0;
    border-bottom: 1px solid var(--slate-90);

    &:last-child { border-bottom: 0; }
  }

  // Время крупно, дата мелко под ним.
  &__when {
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding-top: 1px;
  }

  &__time {
    color: var(--red-45); // контраст не ниже 4,5:1 на светлых фонах
    font-size: 16px;
    font-weight: 800;
    line-height: 1.15;
  }

  &__date {
    color: var(--slate-47);
    font-size: 10.5px;
    font-weight: 600;
    line-height: 1.15;
    white-space: nowrap;
  }

  &__name {
    display: block;
    color: var(--slate-9);
    font-size: 12px;
    font-weight: 750;
    line-height: 1.17;
  }

  &__detail {
    display: block;
    margin-top: 3px;
    color: var(--slate-47);
    font-size: 10.5px;
    line-height: 1.15;
  }

  // Лента на карточке: строки делят высоту, которую задаёт родитель, поровну.
  &--feed {
    display: flex;
    flex-direction: column;
  }

  &--feed &__item { flex: 1 1 auto; }

  // Полный журнал: крупнее строки, список прокручивается внутри диалога.
  &--full {
    padding-top: 8px;
    overflow: auto;
  }

  &--full &__item {
    grid-template-columns: 72px 1fr;
    min-height: 56px;
    padding: 9px 1px;
  }

  &--full &__name { font-size: 15px; }
  &--full &__detail { font-size: 12px; }
  &--full &__date { font-size: 12px; }
}
</style>
