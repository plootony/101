<script setup lang="ts">
// Запасная схема без сети/ключа (из прототипа): маркеры кликабельны, кольца радиуса, масштаб.
import { computed, ref } from 'vue';
import type { LatLng } from '../../types';
import type { WaterObject } from '../../api/types';
import { hydrantSvg, offlineIncidentSvg, sourceSvg, waterTitle } from './mapIcons';
import schemeSvg from './offline-scheme.svg?raw';

const props = defineProps<{
  center: LatLng;
  objects: WaterObject[];
  selectedId: string | null;
  incident?: boolean;
  radius?: number;
  wide?: boolean;
}>();
const emit = defineEmits<{ select: [id: string] }>();

const RINGS = [500, 1000, 1500] as const;
const ZOOM_MIN = 0.75;
const ZOOM_MAX = 1.8;
const zoom = ref(1);

const markers = computed(() => props.objects.map(obj => ({
  obj,
  left: Math.max(7, Math.min(93, 50 + (obj.lng - props.center[1]) * 3800)),
  top: Math.max(7, Math.min(93, 50 - (obj.lat - props.center[0]) * 4400)),
})));

function zoomBy(delta: number) {
  zoom.value = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom.value + delta));
}
defineExpose({
  zoomIn: () => zoomBy(0.15),
  zoomOut: () => zoomBy(-0.15),
  canZoomIn: computed(() => zoom.value < ZOOM_MAX),
  canZoomOut: computed(() => zoom.value > ZOOM_MIN),
});
</script>

<template>
  <div class="offline-scheme" :class="{ 'offline-scheme--compact': !wide }" :style="{ transform: `scale(${zoom})` }">
    <!-- Статичная иллюстрация из прототипа, без пользовательских данных. -->
    <div class="offline-scheme__art" v-html="schemeSvg" />
    <div v-if="incident" class="offline-scheme__rings">
      <div
        v-for="m in RINGS"
        :key="m"
        class="offline-scheme__ring"
        :class="[`offline-scheme__ring--r${m}`, { 'offline-scheme__ring--selected': m === (radius ?? 1500) }]"
      />
    </div>
    <button
      v-for="{ obj, left, top } in markers"
      :key="obj.id"
      type="button"
      class="offline-scheme__marker"
      :class="`offline-scheme__marker--tone-${obj.condition}`"
      :style="{ left: `${left}%`, top: `${top}%` }"
      :title="`${waterTitle(obj)} · ${obj.number}`"
      :aria-label="`${waterTitle(obj)} · ${obj.number}`"
      :aria-pressed="obj.id === selectedId"
      @click="emit('select', obj.id)"
      v-html="obj.type === 'hydrant' ? hydrantSvg : sourceSvg"
    />
    <span v-if="incident" class="offline-scheme__incident" v-html="offlineIncidentSvg" />
  </div>
</template>

<style lang="scss" scoped>
// Корень заполняет контейнер потребителя. Иконки приходят через v-html (статичные SVG),
// scoped-атрибута у них нет — отсюда :deep(svg).
.offline-scheme {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  background: var(--green-94);
  transform-origin: center center;
  transition: transform .16s ease;

  @include reduced-motion { transition: none; }

  &__art {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;

    :deep(svg) {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
  }

  &__rings {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
  }

  &__ring {
    position: absolute;
    top: 50%;
    left: 50%;
    aspect-ratio: 1;
    border: 2px solid;
    border-radius: 50%;
    background: rgb(var(--orange-69-rgb) / .02);
    opacity: .75;
    transform: translate(-50%, -50%);

    &--r500 {
      width: 18%;
      border-color: var(--red-54);
    }

    &--r1000 {
      width: 36%;
      border-color: var(--orange-63);
    }

    &--r1500 {
      width: 54%;
      border-color: var(--orange-73);
    }

    &--selected {
      border-width: 3px;
      box-shadow: 0 0 0 4px rgb(var(--orange-69-rgb) / .08);
      opacity: 1;
    }
  }

  &__marker {
    position: absolute;
    z-index: 3;
    display: grid;
    place-items: center;
    width: 43px;
    height: 43px;
    border: 3px solid var(--map-water);
    border-radius: 50%;
    background: var(--white);
    box-shadow: 0 2px 7px rgb(var(--slate-24-rgb) / .25);
    color: var(--blue-53);
    transform: translate(-50%, -50%);
    cursor: pointer;

    :deep(svg) {
      width: 28px;
      height: 28px;
      fill: currentColor;
    }

    @include pressed { box-shadow: 0 0 0 5px rgb(var(--orange-77-rgb) / .47), 0 3px 9px rgb(var(--blue-32-rgb) / .29); }

    &:focus-visible,
    &[aria-pressed='true'] {
      box-shadow: 0 0 0 5px rgb(var(--orange-77-rgb) / .47), 0 3px 9px rgb(var(--blue-32-rgb) / .29);
    }

    &--tone-bad {
      border-color: var(--orange-68);
      color: var(--orange-68);
    }
  }

  &__incident {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 4;
    width: 50px;
    height: 58px;
    filter: drop-shadow(0 3px 4px rgb(var(--slate-31-rgb) / .37));
    transform: translate(-50%, -65%);
    pointer-events: none;

    :deep(svg) {
      width: 100%;
      height: 100%;
    }
  }

  // Мини-карта (wide=false).
  &--compact &__marker {
    width: 33px;
    height: 33px;

    :deep(svg) {
      width: 21px;
      height: 21px;
    }
  }

  &--compact &__incident {
    width: 39px;
    height: 47px;
  }
}
</style>
