<script setup lang="ts">
// Легенда карты водоисточников: что значит цвет маркера. Значки повторяют маркеры (MapView.vue).
import type { WaterCondition } from '../../api/types';
import { hydrantSvg, incidentPinSvg, sourceSvg, withClass } from './mapIcons';

defineProps<{
  /** Показать место происшествия (карты выезда). */
  incident?: boolean;
  /** Без подложки — когда легенда стоит не поверх карты, а рядом (подвал диалога). */
  plain?: boolean;
}>();

const ITEMS: { tone: WaterCondition; icon: string; label: string }[] = [
  { tone: 'good', icon: hydrantSvg, label: 'Исправен' },
  { tone: 'bad', icon: hydrantSvg, label: 'Неисправен' },
  { tone: 'water', icon: sourceSvg, label: 'Доступен' },
];
const icon = (svg: string) => withClass(svg, 'map-legend__icon');
</script>

<template>
  <ul class="map-legend" :class="{ 'map-legend--plain': plain }" aria-label="Обозначения на карте">
    <li v-for="item in ITEMS" :key="item.tone" class="map-legend__item">
      <span class="map-legend__swatch" :class="`map-legend__swatch--tone-${item.tone}`" aria-hidden="true" v-html="icon(item.icon)" />
      {{ item.label }}
    </li>
    <li v-if="incident" class="map-legend__item">
      <span class="map-legend__swatch map-legend__swatch--incident" aria-hidden="true" v-html="icon(incidentPinSvg)" />
      Место происшествия
    </li>
  </ul>
</template>

<style lang="scss" scoped>
.map-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  margin: 0;
  padding: 7px 12px;
  border-radius: 12px;
  background: rgb(var(--white-rgb) / .94);
  box-shadow: 0 3px 12px rgb(var(--slate-20-rgb) / .14);
  color: var(--slate-23);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.2;
  list-style: none;
  pointer-events: none;

  &--plain {
    padding: 0;
    background: none;
    box-shadow: none;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }

  // Значок — уменьшенный маркер: белый круг с цветной обводкой и пиктограммой того же цвета.
  &__swatch {
    --swatch-color: var(--map-water);
    display: grid;
    flex: 0 0 auto;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 2px solid var(--swatch-color);
    border-radius: 50%;
    background: var(--white);
    color: var(--swatch-color);

    &--tone-good { --swatch-color: var(--map-good); }
    &--tone-bad { --swatch-color: var(--map-bad); }
    &--tone-water { --swatch-color: var(--map-water); }
    &--incident { --swatch-color: var(--red-54); }
  }

  // Пиктограмма приходит через v-html (статичный SVG из mapIcons) — scoped-атрибута у неё нет.
  :deep(.map-legend__icon) {
    width: 13px;
    height: 13px;
    fill: currentColor;
  }

  // Значок места происшествия рисуется обводкой, как в маркере.
  &__swatch--incident :deep(.map-legend__icon) {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
  }
}
</style>
