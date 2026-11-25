<script setup lang="ts">
/**
 * Карта водоисточников (OpenStreetMap, OsmMap.vue) с отложенной загрузкой.
 * Наружу — событие select и методы zoomIn/zoomOut (WaterMapApi в types.ts).
 */
import { computed, defineAsyncComponent, ref } from 'vue';
import { waterMapDefaults, type WaterMapApi, type WaterMapEmits, type WaterMapProps } from './types';

// Те же значения по умолчанию, что у реализаций (булев `wide` иначе стал бы false).
const props = withDefaults(defineProps<WaterMapProps>(), waterMapDefaults);
const emit = defineEmits<WaterMapEmits>();

// Карта с Leaflet грузится отдельным чанком, поэтому стартовый экран не тянет код карт.
// Ref на асинхронный компонент указывает на вложенный.
const MapImpl = defineAsyncComponent(() => import('./OsmMap.vue'));

const impl = ref<WaterMapApi | null>(null);

defineExpose({
  zoomIn: () => impl.value?.zoomIn(),
  zoomOut: () => impl.value?.zoomOut(),
  canZoomIn: computed(() => impl.value?.canZoomIn ?? false),
  canZoomOut: computed(() => impl.value?.canZoomOut ?? false),
});
</script>

<template>
  <MapImpl ref="impl" v-bind="props" @select="(id: string) => emit('select', id)" />
</template>

<style lang="scss">
// НЕ scoped: маркеры создаёт JS (L.divIcon в OsmMap), а не шаблон Vue,
// поэтому scoped-стили до них не доходят. Разметку задают markerClass/markerPinHtml/incident* из mapIcons.ts.
// Вид мини-карты (wide=false) — модификатор map-marker--compact.
.map-marker {
  border: 0;
  outline: none;
  background: transparent;

  // Кольцо фокуса рисует __pin, а не сам элемент маркера.
  &:focus-visible { outline: none; }

  &__pin {
    --pin-color: var(--map-water);
    position: relative;
    display: grid;
    place-items: center;
    width: 50px;
    height: 50px;
    border: 3px solid var(--pin-color);
    border-radius: 50%;
    background: var(--white);
    color: var(--pin-color);
    box-shadow: 0 2px 7px rgb(var(--slate-20-rgb) / .18);
    transition: box-shadow 220ms, scale 220ms, background 220ms;

    @include reduced-motion { transition: none; }
  }

  &--tone-good &__pin { --pin-color: var(--map-good); }
  &--tone-bad &__pin { --pin-color: var(--map-bad); }
  &--tone-water &__pin { --pin-color: var(--map-water); }

  &__icon {
    width: 29px;
    height: 29px;
    fill: currentColor;
  }

  @include pressed {
    .map-marker__pin {
      scale: 1.1;
      box-shadow: 0 4px 17px rgb(var(--slate-17-rgb) / .28);
    }
  }

  &:focus-visible &__pin {
    @include focus-ring(3px, 5px, var(--slate-20));
    scale: 1.1;
    box-shadow: 0 4px 17px rgb(var(--slate-17-rgb) / .28);
  }

  &[aria-pressed='true'] &__pin {
    scale: 1.12;
    box-shadow: 0 0 0 7px rgb(var(--map-bad-rgb) / .18), 0 3px 15px rgb(var(--slate-17-rgb) / .33);
  }

  &__incident {
    display: grid;
    place-items: center;
    width: 37px;
    height: 37px;
    border: 3px solid var(--red-54);
    border-radius: 50%;
    background: var(--white);
    color: var(--red-54);
    box-shadow: 0 0 0 5px rgb(var(--red-54-rgb) / .17), 0 3px 12px rgb(var(--slate-25-rgb) / .28);
  }

  &__incident-icon {
    width: 23px;
    height: 23px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
  }

  // Мини-карта.
  &--compact &__pin {
    width: 38px;
    height: 38px;
    border-width: 2px;
  }

  &--compact &__icon {
    width: 21px;
    height: 21px;
  }

  &--compact &__incident {
    width: 31px;
    height: 31px;
  }

  &--compact &__incident-icon {
    width: 19px;
    height: 19px;
  }
}
</style>
