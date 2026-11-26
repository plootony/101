<script setup lang="ts">
// Расширенная карта водоисточников: масштаб, радиус доступности, карточка гидранта, легенда.
// Кнопки маршрута открывают навигатор по выбору пользователя (services/navigator.ts).
import { computed, nextTick, ref, watch } from 'vue';
import { useMissionMapStore } from '../../stores/missionMap';
import { MISSION_MAX_ZOOM, MISSION_MIN_ZOOM, MISSION_RADII } from '../../config/map';
import { waterTitle } from '../map/mapIcons';
import QueryState from '../common/QueryState.vue';
import { useOverlay } from '../../composables/useOverlay';
import MapView from '../map/MapView.vue';
import MapLegend from '../map/MapLegend.vue';
import { openRoute } from '../../services/navigator';
import CloseIcon from '../common/CloseIcon.vue';

const props = defineProps<{ returnFocus: HTMLElement | null }>();
const state = useMissionMapStore();
const map = ref<InstanceType<typeof MapView> | null>(null);
const closeBtn = ref<HTMLButtonElement | null>(null);
const isOpen = computed(() => state.dialogOpen);

function close() {
  state.dialogOpen = false;
  nextTick(() => props.returnFocus?.focus({ preventScroll: true }));
}
useOverlay(isOpen, close);
watch(isOpen, v => { if (v) nextTick(() => closeBtn.value?.focus({ preventScroll: true })); });

// Карточка гидранта — отдельный слой поверх карты: «Назад» сначала закрывает её.
const hydrantOpen = computed(() => isOpen.value && state.active !== null);
// backOnly: при смене вкладки закрывается только карта, выбранный гидрант сохраняется (как в прототипе).
useOverlay(hydrantOpen, () => { state.activeId = null; }, { backOnly: true });
function closeHydrant() { state.activeId = null; closeBtn.value?.focus({ preventScroll: true }); }

// Маршрут строит навигатор от текущего местоположения устройства.
function routeToIncident() { if (state.incidentAt) openRoute(state.incidentAt); }
function routeToWater() { if (state.active) openRoute([state.active.lat, state.active.lng]); }

const statusLabel = computed(() => ({ bad: 'Неисправен', good: 'Исправен', water: 'Доступен' })[state.active?.condition ?? 'water']);
</script>

<template>
  <Teleport defer to="#registry">
    <div class="mission-map-dialog" :class="{ 'mission-map-dialog--open': isOpen }" :aria-hidden="!isOpen" :inert="isOpen ? undefined : true">
      <div aria-hidden="true" class="mission-map-dialog__shade" @click="close" />
      <section class="mission-map-dialog__panel" role="dialog" aria-modal="true" aria-labelledby="mission-map-title">
        <header class="mission-map-dialog__header">
          <h2 id="mission-map-title" class="mission-map-dialog__title" tabindex="-1">Карта водоисточников</h2>
          <button ref="closeBtn" class="mission-map-dialog__close" type="button" aria-label="Закрыть расширенную карту" @click="close"><CloseIcon /></button>
        </header>
        <div class="mission-map-dialog__scene" aria-label="Интерактивная карта водоисточников">
          <div class="mission-map-dialog__canvas" aria-label="Географическая карта пожарных гидрантов">
            <!-- Карта создаётся при первом открытии и дальше не пересоздаётся. -->
            <MapView
              v-if="state.incidentAt && (isOpen || map)"
              ref="map"
              :center="state.incidentAt" :zoom="13" :min-zoom="MISSION_MIN_ZOOM" :max-zoom="MISSION_MAX_ZOOM"
              :objects="state.waterObjects" :selected-id="state.activeId"
              :incident="state.incidentAt" :radius="state.radius" :radius-colors="state.radiusColors"
              @select="id => (state.activeId = id)"
            />
          </div>
          <QueryState v-if="state.waterError || state.waterLoading" class="mission-map-dialog__water-state" compact :loading="state.waterLoading" :error="state.waterError" @retry="state.refetchWater()" />
          <div class="mission-map-dialog__tools" role="group" aria-label="Масштаб">
            <button class="mission-map-dialog__tool" type="button" aria-label="Приблизить карту на один уровень" :disabled="map ? !map.canZoomIn : false" @click="map?.zoomIn()">+</button>
            <button class="mission-map-dialog__tool" type="button" aria-label="Отдалить карту на один уровень" :disabled="map ? !map.canZoomOut : false" @click="map?.zoomOut()">−</button>
          </div>
          <aside v-if="state.active" class="mission-map-dialog__hydrant" aria-label="Информация о выбранном водоисточнике">
            <div class="mission-map-dialog__hydrant-top">
              <h3 class="mission-map-dialog__hydrant-title">{{ waterTitle(state.active) }}</h3>
              <button class="mission-map-dialog__hydrant-close" type="button" aria-label="Закрыть карточку гидранта" @click="closeHydrant"><CloseIcon /></button>
            </div>
            <span class="mission-map-dialog__hydrant-status" :class="`mission-map-dialog__hydrant-status--tone-${state.active.condition}`">{{ statusLabel }}</span>
            <div aria-hidden="true" class="mission-map-dialog__hydrant-rule" :class="`mission-map-dialog__hydrant-rule--tone-${state.active.condition}`" />
            <section class="mission-map-dialog__hydrant-block"><h4 class="mission-map-dialog__hydrant-heading">Местоположение</h4><p class="mission-map-dialog__hydrant-text">{{ state.active.address }}</p>
              <div class="mission-map-dialog__hydrant-data"><span class="mission-map-dialog__hydrant-label">Координаты</span><strong class="mission-map-dialog__hydrant-value">{{ state.active.lat.toFixed(5) }}, {{ state.active.lng.toFixed(5) }}</strong></div>
            </section>
            <section class="mission-map-dialog__hydrant-block"><h4 class="mission-map-dialog__hydrant-heading">Общая информация</h4>
              <div class="mission-map-dialog__hydrant-data"><span class="mission-map-dialog__hydrant-label">Вид</span><strong class="mission-map-dialog__hydrant-value">{{ state.active.kind }}</strong></div>
              <div class="mission-map-dialog__hydrant-data"><span class="mission-map-dialog__hydrant-label">Учётный номер</span><strong class="mission-map-dialog__hydrant-value">{{ state.active.number }}</strong></div>
            </section>
            <section class="mission-map-dialog__hydrant-block"><h4 class="mission-map-dialog__hydrant-heading">Подразделение</h4><p class="mission-map-dialog__hydrant-text"><strong>{{ state.active.unit }}</strong></p></section>
            <button class="mission-map-dialog__route mission-map-dialog__route--hydrant" type="button" @click="routeToWater"><svg aria-hidden="true" class="mission-map-dialog__route-icon" viewBox="0 0 24 24"><circle cx="5" cy="6" r="2.3" /><circle cx="18" cy="18" r="2.3" /><path d="M5 9v3c0 5 13-1 13 3v1" /></svg>Маршрут до водоисточника</button>
          </aside>
        </div>
        <footer class="mission-map-dialog__footer" aria-label="Управление картой">
          <MapLegend incident plain />
          <div class="mission-map-dialog__radius" role="group" aria-label="Радиус доступности">
            <button v-for="r in MISSION_RADII" :key="r" class="mission-map-dialog__radius-button" type="button" :aria-pressed="state.radius === r" @click="state.radius = r">{{ r }} м</button>
          </div>
          <button class="mission-map-dialog__route mission-map-dialog__route--footer" type="button" @click="routeToIncident"><svg aria-hidden="true" class="mission-map-dialog__route-icon" viewBox="0 0 24 24"><circle cx="5" cy="6" r="2.3" /><circle cx="18" cy="18" r="2.3" /><path d="M5 9v3c0 5 13-1 13 3v1" /></svg>Построить маршрут до происшествия</button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
.mission-map-dialog {
  position: absolute;
  inset: 0;
  z-index: 85;
  display: grid;
  place-items: center;
  padding: 18px 45px;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 270ms, visibility 0s linear 270ms;

  &--open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transition-delay: 0s;
  }

  &__shade {
    position: absolute;
    inset: 0;
    background: rgb(var(--slate-20-rgb) / .34);
    backdrop-filter: blur(2px);
  }

  &__panel {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 1160px;
    height: 100%;
    max-height: 625px;
    overflow: hidden;
    padding: 14px;
    border: 1px solid var(--white);
    border-radius: 22px;
    background: var(--stage);
    box-shadow: 0 24px 75px rgb(var(--blue-12-rgb) / .32);
    transform: translateY(20px) scale(.985);
    transition: transform 270ms;
  }

  &--open &__panel { transform: none; }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 3px 8px 11px;
  }

  &__title {
    color: var(--slate-9);
    font-size: 22px;
    font-weight: 750;
  }

  &__close {
    display: grid;
    flex: 0 0 auto;
    place-items: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--white);
    box-shadow: 0 3px 12px rgb(var(--slate-25-rgb) / .13);
    color: var(--slate-25);
    font-size: 25px;

    @include pressed { background: var(--registry-peach); }
  }

  // Контейнер карты: размер, скругление, подложка и лёгкая дымка поверх тайлов.
  &__scene {
    position: relative;
    flex: 1 1 auto;
    width: 100%;
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--registry-divider);
    border-radius: 15px;
    background: var(--slate-93) var(--mission-static-map) center / cover;
    isolation: isolate;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 2;
      background: rgb(var(--slate-98-rgb) / .1);
      pointer-events: none;
    }
  }

  &__canvas {
    position: absolute;
    inset: 0;
    z-index: 0;
    width: 100%;
    height: 100%;
    background: var(--green-94);
  }

  &__tools {
    position: absolute;
    top: 12px;
    right: 13px;
    z-index: 6;
    display: grid;
    gap: 6px;
  }

  &__tool {
    display: grid;
    flex: 0 0 auto;
    place-items: center;
    width: 35px;
    height: 35px;
    padding: 0;
    border: 1px solid var(--stage);
    border-radius: 10px;
    background: var(--white);
    box-shadow: 0 3px 12px rgb(var(--slate-25-rgb) / .13);
    color: var(--slate-31);
    font-size: 20px;
    font-weight: 500;

    @include touch-target;

    &:disabled { color: var(--slate-71); }
    &:focus-visible { @include focus-ring; }
  }

  &__tool:not(:disabled) {
    cursor: pointer;

    @include pressed { background: var(--orange-96); }
  }

  // Водоисточники загружаются, ждут сети или не загрузились: сообщение поверх карты.
  &__water-state {
    position: absolute;
    bottom: 14px;
    left: 50%;
    z-index: 3;
    border-radius: 14px;
    background: rgb(var(--white-rgb) / .95);
    box-shadow: 0 4px 16px rgb(var(--slate-20-rgb) / .2);
    transform: translateX(-50%);
  }

  // Карточка выбранного водоисточника поверх карты.
  &__hydrant {
    position: absolute;
    top: 15px;
    left: 15px;
    z-index: 8;
    width: 340px;
    max-width: calc(100% - 90px);
    max-height: calc(100% - 30px);
    overflow-y: auto;
    padding: 16px 16px 14px;
    border: 1px solid rgb(var(--white-rgb) / .94);
    border-radius: 19px;
    background: rgb(var(--stage-rgb) / .95);
    box-shadow: 0 13px 28px rgb(var(--slate-25-rgb) / .21);
    // Без backdrop-filter: под карточкой карта, и размытие пересчитывалось бы каждый кадр при её сдвиге;
    // при непрозрачности фона 95 % его всё равно почти не видно.
    scrollbar-width: thin;
  }

  &__hydrant-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  &__hydrant-title {
    margin: 0 0 8px;
    font-size: 19px;
    letter-spacing: -.35px;
  }

  &__hydrant-close {
    display: grid;
    place-items: center;
    width: 29px;
    height: 29px;
    padding: 0;
    border: 0;
    border-radius: 9px;
    background: var(--mist);
    color: var(--slate-34);
    font-size: 22px;

    @include touch-target;

    @include pressed { background: var(--registry-peach); }
  }

  &__hydrant-status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 9px;
    border-radius: 16px;
    font-size: 12px;
    font-weight: 750;

    // Значок состояния; символ и цвет задаёт тон.
    &::before {
      display: grid;
      place-items: center;
      width: 15px;
      height: 15px;
      border-radius: 50%;
      color: var(--white);
      font-size: 10px;
      font-weight: 800;
    }
  }

  &__hydrant-status--tone-bad {
    background: var(--red-94);
    color: var(--red-45); // контраст 4,6:1

    &::before {
      content: '!';
      background: var(--red-51);
    }
  }

  &__hydrant-status--tone-good {
    background: var(--objects-green-bg);
    color: var(--objects-green); // 4,6:1

    &::before {
      content: '✓';
      background: var(--objects-green);
    }
  }

  &__hydrant-status--tone-water {
    background: var(--cold);
    color: var(--blue); // 5,9:1

    &::before {
      content: '●';
      background: var(--blue);
    }
  }

  &__hydrant-rule {
    height: 3px;
    margin: 11px 0 10px;
    border-radius: 4px;

    &--tone-bad { background: linear-gradient(90deg, var(--orange-64) 0 30%, var(--objects-border) 30%); }
    &--tone-good { background: linear-gradient(90deg, var(--map-good) 0 30%, var(--objects-border) 30%); }
    &--tone-water { background: linear-gradient(90deg, var(--map-water) 0 30%, var(--objects-border) 30%); }
  }

  &__hydrant-block {
    margin-top: 8px;
    padding: 10px 11px;
    border-radius: 11px;
    background: linear-gradient(135deg, var(--cold), var(--registry-divider));
  }

  &__hydrant-heading {
    margin: 0 0 6px;
    color: var(--slate-25);
    font-size: 13px;
  }

  &__hydrant-text {
    color: var(--slate-25);
    font-size: 12px;
    line-height: 1.42;
  }

  &__hydrant-data {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding: 5px 0;
    border-bottom: 1px dashed var(--line);
    font-size: 12px;

    &:last-child { border-bottom: 0; }
  }

  &__hydrant-label { color: var(--slate-45); }

  &__hydrant-value {
    font-weight: 700;
    text-align: right;
  }

  &__route {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border: 0;
    border-radius: 10px;
    // Белый мелкий текст — только на --orange-action (контраст ≥ 4,5:1), см. STYLE-GUIDE.
    background: var(--orange-action);
    color: var(--white);
    font-weight: 700;
    white-space: nowrap;
    transition: background .18s;

    @include touch-target;

    @include pressed { background: var(--orange-action-hover); }

    &:focus-visible { @include focus-ring; }

    &--hydrant {
      width: 100%;
      min-height: 37px;
      margin-top: 11px;
      padding: 4px 10px;
      font-size: 12px;
    }

    &--footer {
      min-height: 35px;
      padding: 5px 14px;
      font-size: 11px;
    }
  }

  &__route-icon {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
  }

  &__footer {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: flex-end;
    gap: 18px;
    min-height: 55px;
    padding: 11px 7px 0;
  }

  &__radius {
    display: flex;
    gap: 5px;
    margin-left: auto;
  }

  &__radius-button {
    display: grid;
    place-items: center;
    min-width: 61px;
    min-height: 35px;
    padding: 4px 8px;
    border: 1px solid transparent;
    border-radius: 9px;
    background: var(--mist);
    color: var(--slate-45);
    font-size: 11px;
    font-weight: 650;
    cursor: pointer;

    @include touch-target;

    @include pressed { background: var(--orange-92); }

    &[aria-pressed='true'] {
      border-color: var(--orange-69);
      background: var(--registry-peach);
      color: var(--orange-action-hover);
    }

    &:focus-visible { @include focus-ring; }
  }
}
</style>
