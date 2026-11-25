<script setup lang="ts">
// Большая интерактивная карта объекта («Развернуть карту» в ObjectModal и ObjectFullScreen).
// Слой в стеке useOverlay: «Назад» и Esc закрывают сначала карту, потом карточку под ней.
import { nextTick, ref, toRef, watch } from 'vue';
import type { LatLng } from '../../types';
import type { WaterObject } from '../../api/types';
import { useOverlay } from '../../composables/useOverlay';
import LocationMap from '../map/LocationMap.vue';
import MapLegend from '../map/MapLegend.vue';
import CloseIcon from '../common/CloseIcon.vue';

const props = defineProps<{
  open: boolean;
  /** Кнопка «Развернуть карту»: фокус возвращается на неё при закрытии. */
  returnFocus: HTMLElement | null;
  center: LatLng;
  objectName: string;
  address: string;
  /** Водоисточники вокруг объекта. */
  water: WaterObject[];
}>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();
const closeBtn = ref<HTMLButtonElement | null>(null);

function close() {
  emit('update:open', false);
  nextTick(() => { if (props.returnFocus?.isConnected) props.returnFocus.focus({ preventScroll: true }); });
}
useOverlay(toRef(props, 'open'), close);
watch(() => props.open, v => { if (v) nextTick(() => closeBtn.value?.focus({ preventScroll: true })); });
</script>

<template>
  <Teleport defer to="#registry">
    <div class="object-map-dialog" :class="{ 'object-map-dialog--open': open }" :aria-hidden="!open" :inert="open ? undefined : true" role="presentation">
      <div class="object-map-dialog__shade" @click="close" />
      <section class="object-map-dialog__panel" role="dialog" aria-modal="true" aria-labelledby="objects-map-title">
        <header class="object-map-dialog__header">
          <div class="object-map-dialog__heading">
            <span class="object-map-dialog__kicker">Местоположение объекта</span>
            <h2 id="objects-map-title" class="object-map-dialog__title">{{ objectName }}</h2>
          </div>
          <button ref="closeBtn" class="object-map-dialog__close" type="button" aria-label="Закрыть карту" title="Закрыть карту" @click="close"><CloseIcon /></button>
        </header>
        <!-- Карта монтируется только при открытии: Leaflet считает размер по видимому контейнеру. -->
        <LocationMap v-if="open" class="object-map-dialog__map" :center="center" :zoom="15" :water="water" interactive :title="`Карта: ${address}`" />
        <div class="object-map-dialog__caption">
          <svg class="object-map-dialog__caption-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s7-7.5 7-12A7 7 0 0 0 5 9c0 4.5 7 12 7 12Z" /><circle cx="12" cy="9" r="2.3" /></svg>
          <span class="object-map-dialog__address">{{ address }}</span>
          <MapLegend v-if="water.length" class="object-map-dialog__legend" plain />
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
// Поверх карточки объекта (z-index 35) и полного экрана (60).
.object-map-dialog {
  position: absolute;
  inset: 0;
  z-index: 110;
  display: grid;
  place-items: center;
  padding: 22px;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity .18s, visibility 0s linear .18s;

  &--open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transition-delay: 0s;
  }

  &__shade {
    position: absolute;
    inset: 0;
    background: rgb(var(--slate-17-rgb) / .5);
    backdrop-filter: blur(2px);
  }

  &__panel {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: min(1120px, 100%);
    height: min(720px, 100%);
    padding: 16px 18px 14px;
    border-radius: 19px;
    background: var(--stage);
    box-shadow: 0 20px 65px rgb(var(--blue-12-rgb) / .39);
  }

  &__header {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 2px 12px;
  }

  &__heading { min-width: 0; }

  &__kicker {
    color: var(--slate-47);
    font-size: 12px;
  }

  &__title {
    margin-top: 4px;
    color: var(--slate-9);
    font-size: 22px;
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -.6px;
  }

  &__close {
    display: grid;
    flex: 0 0 44px;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--mist);
    box-shadow: 0 2px 8px rgb(var(--slate-25-rgb) / .11);
    color: var(--slate-20);
    font-size: 27px;
    line-height: 1;

    @include pressed { background: var(--registry-peach); }
  }

  // Корень LocationMap: занимает всё свободное место панели.
  &__map {
    flex: 1 1 auto;
    min-height: 0;
    border: 1px solid var(--white);
    border-radius: 14px;
    box-shadow: 0 4px 11px rgb(var(--blue-43-rgb) / .13);
  }

  &__caption {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 9px;
    margin: 12px 2px 0;
    color: var(--ink);
    font-size: 16px;
    font-weight: 650;
    line-height: 1.3;
  }

  &__address {
    flex: 1 1 auto;
    min-width: 0;
  }

  &__legend { flex: 0 0 auto; }

  &__caption-icon {
    flex: 0 0 20px;
    width: 20px;
    height: 20px;
    fill: none;
    stroke: var(--blue-44);
    stroke-width: 1.85;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
}
</style>
