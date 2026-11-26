<script setup lang="ts">
// Мини-карта водоисточников на карточке выезда. Кнопка «Развернуть» открывает MissionMapDialog.
// «Построить маршрут до происшествия» открывает навигатор по выбору пользователя (services/navigator.ts).
import { ref } from 'vue';
import { useMissionMapStore } from '../../stores/missionMap';
import { MISSION_MAX_ZOOM, MISSION_MIN_ZOOM } from '../../config/map';
import MapView from '../map/MapView.vue';
import QueryState from '../common/QueryState.vue';
import { openRoute } from '../../services/navigator';

const mapState = useMissionMapStore();
// Масштаб 13: круг радиуса 1500 м виден целиком, а водоисточники рядом с местом ЧС расходятся
// так, что по каждому маркеру можно попасть пальцем (при 12 они сливались в одно пятно, при 14 круг уходит за край).
const MINI_MAP_ZOOM = 13;
const expandButton = ref<HTMLButtonElement | null>(null);
/** Кнопка, открывшая диалог: на неё вернётся фокус после закрытия. */
const opener = ref<HTMLButtonElement | null>(null);

function openMap(from = expandButton.value) { opener.value = from; mapState.dialogOpen = true; }
function onMiniSelect(id: string) { mapState.activeId = id; openMap(); }
function onRoute() { if (mapState.incidentAt) openRoute(mapState.incidentAt); }

// Родитель передаёт кнопку диалогу как цель возврата фокуса.
defineExpose({ returnFocus: opener });
</script>

<template>
  <section class="mission-mini-map-card" aria-label="Карта водоисточников">
    <div class="mission-mini-map-card__header">
      <h3 class="mission-mini-map-card__title">Карта водоисточников</h3>
      <button ref="expandButton" class="mission-mini-map-card__expand" type="button" aria-label="Развернуть карту водоисточников" title="Развернуть карту" @click="openMap()">
        <svg aria-hidden="true" class="mission-mini-map-card__expand-icon" viewBox="0 0 24 24"><path d="M9 4H4v5m11 11h5v-5M4 4l6 6m10 10-6-6M15 4h5v5M20 4l-6 6" /></svg>
      </button>
    </div>
    <div class="mission-mini-map-card__scene" aria-label="Интерактивная мини-карта водоисточников">
      <div class="mission-mini-map-card__canvas" aria-label="Карта водоисточников с местом происшествия">
        <MapView
          v-if="mapState.incidentAt"
          :center="mapState.incidentAt" :zoom="MINI_MAP_ZOOM" :min-zoom="MISSION_MIN_ZOOM" :max-zoom="MISSION_MAX_ZOOM"
          :objects="mapState.waterObjects" :selected-id="mapState.activeId"
          :incident="mapState.incidentAt" :radius="mapState.radius" :radius-colors="mapState.radiusColors"
          :wide="false"
          @select="onMiniSelect"
        />
      </div>
      <QueryState v-if="mapState.waterError || mapState.waterLoading" class="mission-mini-map-card__water-state" compact :loading="mapState.waterLoading" :error="mapState.waterError" @retry="mapState.refetchWater()" />
    </div>
    <button class="mission-mini-map-card__route-button" type="button" @click="onRoute"><svg aria-hidden="true" class="mission-mini-map-card__route-icon" viewBox="0 0 24 24"><circle cx="5" cy="6" r="2.3" /><circle cx="18" cy="18" r="2.3" /><path d="M5 9v3c0 5 13-1 13 3v1" /></svg><span>Построить маршрут до происшествия</span></button>
  </section>
</template>

<style lang="scss" scoped>
.mission-mini-map-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 348px;
  padding: 10px;
  border: 1px solid var(--objects-border);
  border-radius: 17px;
  background: linear-gradient(135deg, var(--white), var(--mist));
  box-shadow: 0 4px 14px rgb(var(--blue-32-rgb) / .14);

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 48px;
    // Под кнопкой «на весь экран» тот же отступ, что над ней и справа.
    margin-bottom: $expand-corner-inset;
    padding-right: $expand-corner-space - 10px; // справа кнопка «на весь экран»
  }

  &__title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 0;
    color: var(--ink);
    font-size: 20px;
    font-weight: 750;
    line-height: 1.15;
  }

  // Яркая увеличенная кнопка открытия карты. z-index у флекс-элемента поднимает её тень над картой.
  &__expand {
    @include expand-button;
    @include expand-button-corner;
  }

  &__expand-icon { @include expand-button-icon; }

  &__scene {
    position: relative;
    flex: 1 1 auto;
    width: 100%;
    min-height: 230px;
    overflow: hidden;
    border-radius: 10px;
    background: var(--green-94);
    isolation: isolate;
  }

  &__canvas {
    position: absolute;
    inset: 0;
    z-index: 0;
    width: 100%;
    height: 100%;
    background: var(--green-94);
  }

  // Водоисточники загружаются, ждут сети или не загрузились: сообщение поверх карты, внизу.
  &__water-state {
    position: absolute;
    right: 8px;
    bottom: 8px;
    left: 8px;
    z-index: 1;
    border-radius: 12px;
    background: rgb(var(--white-rgb) / .95);
    box-shadow: 0 4px 16px rgb(var(--slate-20-rgb) / .2);
  }

  &__route-button {
    display: flex;
    flex: 0 0 41px;
    align-items: center;
    justify-content: center;
    gap: 5px;
    width: 100%;
    min-height: 41px;
    margin-top: 9px;
    padding: 6px;
    border: 0;
    border-radius: 10px;
    // Белый текст 15 px — только на --orange-action (контраст ≥ 4,5:1), см. STYLE-GUIDE.
    background: linear-gradient(100deg, var(--orange-action), var(--orange-action-hover));
    color: var(--white);
    font-size: 15px;
    font-weight: 700;
    white-space: nowrap;
    transition: filter .2s, transform .2s;

    @include touch-target;

    @include pressed {
      filter: brightness(.94);
      transform: scale(.98);
    }

    &:focus-visible { @include focus-ring(3px, 3px, var(--blue-33)); }
  }

  &__route-icon {
    flex: 0 0 23px;
    width: 23px;
    height: 23px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
  }
}
</style>
