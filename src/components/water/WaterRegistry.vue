<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { WATER_MAX_ZOOM, WATER_MIN_ZOOM } from '../../config/map';
import { useWaterArea } from '../../queries/registries';
import { useOverlay } from '../../composables/useOverlay';
import { openRoute } from '../../services/navigator';
import MapView from '../map/MapView.vue';
import MapLegend from '../map/MapLegend.vue';
import { statusSvg, statusText, waterTitle } from '../map/mapIcons';
import QueryState from '../common/QueryState.vue';
import CloseIcon from '../common/CloseIcon.vue';

// Район выезда подразделения: центр карты и водоисточники.
const area = useWaterArea();
const waterObjects = computed(() => area.data.value?.objects ?? []);

const map = ref<InstanceType<typeof MapView> | null>(null);
const activeId = ref<string | null>(null);

// Как в макете: при открытии сразу показана карточка объекта в центре района (ближайшего к центру карты).
let autoSelected = false;
watch(() => area.data.value, a => {
  if (!a || autoSelected || !a.objects.length) return;
  autoSelected = true;
  const d2 = (o: { lat: number; lng: number }) => (o.lat - a.center[0]) ** 2 + (o.lng - a.center[1]) ** 2;
  activeId.value = a.objects.reduce((best, o) => (d2(o) < d2(best) ? o : best)).id;
}, { immediate: true });
let infoOrigin: HTMLElement | null = null;

const active = computed(() => waterObjects.value.find(o => o.id === activeId.value) ?? null);
const infoOpen = computed(() => active.value !== null);

function select(id: string) {
  infoOrigin = document.activeElement as HTMLElement | null;
  activeId.value = id;
}
function closeInfo() {
  activeId.value = null;
  nextTick(() => { if (infoOrigin?.isConnected) infoOrigin.focus({ preventScroll: true }); });
}
useOverlay(infoOpen, closeInfo);

/** Маршрут до выбранного объекта строит навигатор по выбору пользователя, от текущего местоположения. */
function onBuildRoute() {
  if (active.value) openRoute([active.value.lat, active.value.lng]);
}
</script>

<template>
  <div id="water-map-view" class="water-registry" role="tabpanel" aria-labelledby="tab-water">
    <div class="water-registry__surface">
      <div class="water-registry__canvas" aria-label="Интерактивная карта пожарных гидрантов и водоисточников">
        <MapView
          v-if="area.data.value"
          ref="map"
          :center="area.data.value.center" :zoom="16" :min-zoom="WATER_MIN_ZOOM" :max-zoom="WATER_MAX_ZOOM"
          :objects="waterObjects" :selected-id="activeId"
          @select="select"
        />
      </div>
      <MapLegend v-if="area.data.value" class="water-registry__legend" />
      <QueryState v-if="!area.data.value" class="water-registry__state" :loading="!area.error.value" :error="area.error.value" @retry="area.refetch()" />
      <div class="water-registry__zoom" role="group" aria-label="Управление масштабом карты">
        <button class="water-registry__zoom-button" type="button" aria-label="Приблизить карту" title="Приблизить" :disabled="map ? !map.canZoomIn : false" @click="map?.zoomIn()">+</button>
        <button class="water-registry__zoom-button" type="button" aria-label="Отдалить карту" title="Отдалить" :disabled="map ? !map.canZoomOut : false" @click="map?.zoomOut()">−</button>
      </div>

      <section class="water-registry__info" :class="{ 'water-registry__info--open': infoOpen }" :aria-hidden="!infoOpen" :inert="infoOpen ? undefined : true" aria-labelledby="water-info-title">
        <template v-if="active">
          <div class="water-registry__info-top">
            <h2 id="water-info-title" class="water-registry__info-title">{{ waterTitle(active) }}</h2>
            <button class="water-registry__info-close" type="button" aria-label="Закрыть информацию об объекте" @click="closeInfo"><CloseIcon /></button>
          </div>
          <div class="water-registry__status" :class="`water-registry__status--tone-${active.condition}`"><span v-html="statusSvg[active.condition]" class="water-registry__status-icon" /><span>{{ statusText[active.condition] }}</span></div>
          <div class="water-registry__rule" :class="`water-registry__rule--tone-${active.condition}`" />
          <div class="water-registry__grid">
            <div class="water-registry__card">
              <div class="water-registry__card-heading">
                <svg class="water-registry__card-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 22s8-8.2 8-14A8 8 0 0 0 4 8c0 5.8 8 14 8 14Z" /><circle cx="12" cy="8" r="3" /></svg>
                <span>Местоположение</span>
              </div>
              <div class="water-registry__address">{{ active.address }}</div>
              <div class="water-registry__data-row"><span class="water-registry__data-key">Координаты</span><span class="water-registry__data-value">{{ active.lat.toFixed(5) }}, {{ active.lng.toFixed(5) }}</span></div>
            </div>
            <div class="water-registry__card">
              <div class="water-registry__card-heading">
                <svg class="water-registry__card-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10v.2" /></svg>
                <span>Общая информация</span>
              </div>
              <div class="water-registry__general">
                <div class="water-registry__data-row water-registry__data-row--list"><span class="water-registry__data-key">Вид</span><span class="water-registry__data-value">{{ active.kind }}</span></div>
                <div class="water-registry__data-row water-registry__data-row--list"><span class="water-registry__data-key">Учётный номер</span><span class="water-registry__data-value">{{ active.number }}</span></div>
              </div>
            </div>
          </div>
          <div class="water-registry__card water-registry__card--unit">
            <div class="water-registry__card-heading">
              <svg class="water-registry__card-icon" aria-hidden="true" viewBox="0 0 24 24"><rect height="5" rx="1" width="6" x="9" y="2" /><rect height="5" rx="1" width="7" x="2" y="17" /><rect height="5" rx="1" width="7" x="15" y="17" /><path d="M12 7v5m-6 5v-5h12v5" /></svg>
              <span>Подразделение</span>
            </div>
            <div class="water-registry__unit-value">{{ active.unit }}</div>
          </div>
          <div class="water-registry__route-row">
            <button class="water-registry__route-button" type="button" @click="onBuildRoute">
              <svg class="water-registry__route-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="5" cy="19" r="3" /><circle cx="19" cy="5" r="3" /><path d="M5 16V9c0-3 5-3 7-3h3M19 8v7c0 4-7 2-7 5H9" /></svg>
              <span>Построить маршрут до водоисточника</span>
            </button>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.water-registry {
  position: absolute;
  inset: 118px 0 0;
  padding: 11px 13px 12px;
  background: var(--stage);
  isolation: isolate;

  &__surface {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    border: 1px solid rgb(var(--white-rgb) / .9);
    border-radius: 21px;
    background: var(--slate-95);
    box-shadow: 0 4px 21px rgb(var(--slate-25-rgb) / .13);
  }

  // Контейнер карты: z-index 0 держит слои карты под кнопками масштаба и панелью.
  &__canvas {
    position: absolute;
    inset: 0;
    z-index: 0;
    width: 100%;
    height: 100%;
    background: var(--green-94);
  }

  // Плавающие кнопки масштаба справа над тайлами.
  // Под карточкой объекта (790): высокая карточка может закрыть легенду, но не наоборот.
  &__legend {
    position: absolute;
    top: 18px;
    left: 18px;
    z-index: 780;
  }

  &__zoom {
    position: absolute;
    top: 18px;
    right: 18px;
    z-index: 800;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--registry-divider);
    border-radius: 15px;
    background: rgb(var(--white-rgb) / .97);
    box-shadow: 0 5px 16px rgb(var(--slate-20-rgb) / .2);
  }

  &__zoom-button {
    display: grid;
    place-items: center;
    width: 47px;
    height: 45px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--slate-20);
    font-size: 27px;
    font-weight: 400;

    & + & { border-top: 1px solid var(--registry-divider); }

    &:not(:disabled) {
      @include pressed { background: var(--orange-96); }
    }

    &:disabled {
      color: var(--slate-78);
      cursor: not-allowed;
    }
  }

  // Информационная панель слева снизу, карта справа остаётся доступной.
  &__info {
    position: absolute;
    bottom: 11px;
    left: 11px;
    z-index: 790;
    display: flex;
    flex-direction: column;
    width: 515px;
    max-width: calc(100% - 94px);
    max-height: calc(100% - 22px);
    padding: 18px 19px 17px;
    overflow-x: hidden;
    overflow-y: auto;
    border: 1px solid rgb(var(--white-rgb) / .91);
    border-radius: var(--map-panel-radius);
    background: linear-gradient(150deg, var(--white) 0%, var(--slate-98) 51%, var(--mist) 100%);
    box-shadow: var(--map-panel-shadow);
    @include scrollbar-thin(var(--slate-78));
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(17px);
    transition: opacity 260ms, transform 260ms, visibility 0s linear 260ms;

    &--open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateY(0);
      transition-delay: 0s;
    }
  }

  &__info-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  &__info-title {
    color: var(--ink);
    font-size: 23px;
    font-weight: 700;
    letter-spacing: -.65px;
    line-height: 1.25;
  }

  &__info-close {
    display: grid;
    flex: 0 0 40px;
    place-items: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    border-radius: 13px;
    background: var(--stage);
    box-shadow: 0 3px 9px rgb(var(--blue-43-rgb) / .14);
    color: var(--slate-47);
    font-size: 26px;
    font-weight: 400;
    line-height: 1;

    @include touch-target;

    @include pressed {
      background: var(--registry-peach);
      color: var(--orange);
    }
  }

  &__status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    width: fit-content;
    min-height: 27px;
    margin-top: 1px;
    padding: 3px 11px 3px 8px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 700;

    &--tone-bad {
      background: var(--red-96);
      color: var(--red-45); // контраст 4,7:1
    }

    &--tone-good {
      background: var(--objects-green-bg);
      color: var(--objects-green); // 4,6:1
    }

    &--tone-water {
      background: var(--slate-94);
      color: var(--blue); // 5,8:1
    }
  }

  // Иконка статуса приходит через v-html (статичный SVG из mapIcons) — scoped-атрибута у неё нет.
  &__status-icon {
    display: contents;

    :deep(svg) {
      width: 18px;
      height: 18px;
      fill: currentColor;
    }
  }

  &__rule {
    position: relative;
    flex: 0 0 3px;
    height: 3px;
    margin: 13px 0 16px;
    border-radius: 999px;
    background: var(--line);

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 27%;
      height: 100%;
      border-radius: inherit;
      background: var(--orange);
    }

    &--tone-good::before { background: var(--map-good); }
    &--tone-water::before { background: var(--map-water); }
  }

  &__grid {
    display: grid;
    grid-template-columns: 1fr .93fr;
    gap: 14px;
  }

  &__card {
    min-width: 0;
    border: 1px solid var(--registry-divider);
    border-radius: var(--map-card-radius);
    background: linear-gradient(145deg, var(--registry-divider), var(--mist) 56%, var(--slate-98));

    &--unit { margin-top: 13px; }
  }

  &__card-heading {
    display: flex;
    align-items: center;
    gap: 9px;
    min-height: 35px;
    padding: 6px 13px;
    border-radius: var(--map-card-radius) var(--map-card-radius) 7px 7px;
    background: linear-gradient(90deg, var(--mist), var(--cold));
    color: var(--ink);
    font-size: 14px;
    font-weight: 700;
    line-height: 1.3;
  }

  &__card-icon {
    flex: 0 0 19px;
    width: 19px;
    height: 19px;
    fill: none;
    stroke: var(--slate-47);
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &__address {
    min-height: 64px;
    padding: 9px 13px 4px;
    color: var(--slate-25);
    font-size: 13px;
    line-height: 1.4;
  }

  &__data-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 9px;
    padding: 8px 13px;
    border-top: 1px solid var(--objects-border);
    font-size: 12px;
    line-height: 1.35;

    // Строки списка внутри «Общей информации»: отступы задаёт __general.
    &--list {
      padding: 8px 0;

      &:first-child { border-top: 0; }
    }
  }

  &__data-key { color: var(--slate-47); }

  &__data-value {
    color: var(--slate-20);
    font-weight: 600;
    text-align: right;
  }

  &__general { padding: 5px 13px 0; }

  &__unit-value {
    padding: 10px 13px;
    color: var(--slate-25);
    font-size: 13px;
  }

  // Загрузка или ошибка: по центру области карты.
  &__state {
    position: absolute;
    inset: 0;
    z-index: 2;
  }

  &__route-row {
    display: flex;
    justify-content: flex-end;
    margin-top: 17px;
  }

  &__route-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    min-height: 44px;
    padding: 0 17px;
    border: 0;
    border-radius: 13px;
    // Белый текст — только на --orange-action (контраст ≥ 4,5:1), см. STYLE-GUIDE.
    background: linear-gradient(110deg, var(--orange-action), var(--orange-action-hover));
    box-shadow: 0 5px 11px rgb(var(--orange-rgb) / .19);
    color: var(--white);
    font-size: 13px;
    font-weight: 600;
    text-align: center;
    transition: filter .2s, transform .2s;

    @include pressed {
      filter: brightness(.94);
      transform: scale(.98);
    }

    &:focus-visible { @include focus-ring(3px, 3px); }
  }

  &__route-icon {
    width: 19px;
    height: 19px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
}
</style>
