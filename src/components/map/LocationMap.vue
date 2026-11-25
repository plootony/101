<script setup lang="ts">
/**
 * Карта местоположения объекта (карточка объекта защиты) с водоисточниками вокруг (`water`).
 * OSM — карта Leaflet с маркером объекта и маркерами водоисточников (те же, что на картах водоисточников). По умолчанию статичная (без жестов, как в макете);
 * `interactive` включает перетаскивание, масштаб жестами/колесом/клавиатурой и свои кнопки «+»/«−»
 * (большая карта в ObjectMapDialog).
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { LayerGroup, Map as LeafletMap, Marker } from 'leaflet';
import type { WaterObject } from '../../api/types';
import { OSM_ATTRIBUTION, OSM_TILE_URL } from '../../config/map';
import type { LatLng } from '../../types';
import { markerClass, markerPinHtml, offlineIncidentSvg, statusText, waterTitle, withClass } from './mapIcons';
import { useOnline } from '../../composables/useOnline';

const MIN_ZOOM = 5;
const MAX_ZOOM = 19;

const props = withDefaults(defineProps<{
  center: LatLng;
  zoom?: number;
  title: string;
  interactive?: boolean;
  /** Водоисточники вокруг объекта. */
  water?: WaterObject[];
}>(), {
  zoom: 13,
  interactive: false,
  water: () => [],
});
const host = ref<HTMLElement | null>(null);
const currentZoom = ref(props.zoom);
let map: LeafletMap | null = null;
let pin: Marker | null = null;
let waterLayer: LayerGroup | null = null;
let leaflet: typeof import('leaflet') | null = null;
let disposed = false;
let observer: ResizeObserver | null = null;
const online = useOnline();
/**
 * Карта создана. Без сети не создаём её вовсе (были бы серые клетки без плиток) — показываем заглушку
 * и создаём карту, когда связь появится. Созданная карта остаётся и без сети: загруженные плитки видны.
 */
const started = ref(false);

onMounted(init);
watch(online, value => { if (value) void init(); });

async function init() {
  if (started.value || disposed || !online.value) return;
  started.value = true;
  await nextTick();
  if (disposed || !host.value) return;
  // Leaflet грузится отдельным чанком только когда карта действительно нужна.
  const [{ default: L }] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
  if (disposed || !host.value) return;
  leaflet = L;
  const live = props.interactive;
  map = L.map(host.value, {
    zoomControl: false, attributionControl: true, dragging: live, touchZoom: live,
    scrollWheelZoom: live, doubleClickZoom: live, boxZoom: false, keyboard: live,
    minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM,
  }).setView(props.center, props.zoom);
  map.attributionControl.setPrefix(false);
  map.on('zoomend', () => { if (map) currentZoom.value = map.getZoom(); });
  L.tileLayer(OSM_TILE_URL, { maxZoom: MAX_ZOOM, attribution: OSM_ATTRIBUTION }).addTo(map);
  pin = L.marker(props.center, {
    interactive: false,
    keyboard: false,
    icon: L.divIcon({
      // Разметку маркера создаёт Leaflet — стили в несcoped-блоке ниже.
      className: 'location-map__pin',
      html: withClass(offlineIncidentSvg, 'location-map__pin-icon'),
      iconSize: [34, 40],
      iconAnchor: [17, 38],
    }),
    // Объект — поверх водоисточников.
    zIndexOffset: 1000,
  }).addTo(map);
  waterLayer = L.layerGroup().addTo(map);
  syncWater();
  // Модалка и полноэкранная карточка открываются с анимацией — пересчитываем размер.
  observer = new ResizeObserver(() => map?.invalidateSize({ pan: false }));
  observer.observe(host.value);
}

/** Карточка водоисточника по нажатию на маркер (большая карта). Текст — через textContent: адрес приходит с сервера. */
function waterPopup(obj: WaterObject): HTMLElement {
  const box = document.createElement('div');
  const line = (cls: string, text: string) => {
    const el = document.createElement('div');
    el.className = `location-map__popup-${cls}`;
    el.textContent = text;
    box.append(el);
  };
  line('title', `${waterTitle(obj)} ${obj.number}`);
  line(`status location-map__popup-status--tone-${obj.condition}`, `${statusText[obj.condition]} · ${obj.kind}`);
  line('address', obj.address);
  return box;
}

/** Маркеры водоисточников: список приходит отдельным запросом и может прийти позже карты. */
function syncWater() {
  const L = leaflet;
  if (!L || !waterLayer) return;
  waterLayer.clearLayers();
  const wide = props.interactive;
  const size = wide ? 50 : 38;
  for (const obj of props.water) {
    const label = `${waterTitle(obj)} ${obj.number}: ${obj.address}`;
    const marker = L.marker([obj.lat, obj.lng], {
      icon: L.divIcon({ className: markerClass(obj, wide), html: markerPinHtml(obj), iconSize: [size, size], iconAnchor: [size / 2, size / 2] }),
      interactive: wide,
      keyboard: wide,
      title: wide ? label : '',
      alt: label,
    });
    if (wide) {
      marker.bindPopup(() => waterPopup(obj), { className: 'location-map__popup', offset: [0, -size / 2 + 4], maxWidth: 280 });
      marker.on('add', () => {
        const el = marker.getElement();
        el?.setAttribute('role', 'button');
        el?.setAttribute('aria-label', label);
      });
    }
    waterLayer.addLayer(marker);
  }
}
watch(() => props.water, syncWater);

onBeforeUnmount(() => { disposed = true; observer?.disconnect(); map?.remove(); map = null; });
// Координаты приходят с сервера: другой объект или уточнённое место — переносим карту и метку.
watch(() => props.center, center => { pin?.setLatLng(center); map?.setView(center, map.getZoom()); });

function zoomBy(delta: 1 | -1) {
  if (delta > 0) map?.zoomIn(); else map?.zoomOut();
}
</script>

<template>
  <div v-if="!started" class="location-map location-map--offline" role="img" :aria-label="title">
    <span class="location-map__offline-text">Нет сети: карта загрузится, когда связь появится</span>
  </div>
  <div v-else-if="interactive" class="location-map location-map--interactive">
    <div ref="host" class="location-map__canvas" role="region" aria-roledescription="карта" :aria-label="title" />
    <div class="location-map__zoom" role="group" aria-label="Масштаб карты">
      <button class="location-map__zoom-button" type="button" aria-label="Приблизить" title="Приблизить" :disabled="currentZoom >= MAX_ZOOM" @click="zoomBy(1)">
        <svg class="location-map__zoom-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
      </button>
      <button class="location-map__zoom-button" type="button" aria-label="Отдалить" title="Отдалить" :disabled="currentZoom <= MIN_ZOOM" @click="zoomBy(-1)">
        <svg class="location-map__zoom-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14" /></svg>
      </button>
    </div>
  </div>
  <div v-else ref="host" class="location-map location-map--osm" role="img" :aria-label="title" />
</template>

<style lang="scss" scoped>
// Заполняет контейнер потребителя (размер задаёт он).
.location-map {
  display: block;
  width: 100%;
  height: 100%;

  // Контейнер Leaflet: фон и шрифт поверх leaflet.css (атрибуция — в styles/libs/_leaflet.scss).
  &--osm {
    background: var(--registry-divider);
    font-family: var(--font-base);
  }

  // Карта ещё не создана: нет сети.
  &--offline {
    display: grid;
    place-items: center;
    padding: 12px;
    background: var(--registry-divider);
  }

  &__offline-text {
    color: var(--slate-47);
    font-size: 14px;
    font-weight: 600;
    text-align: center;
  }

  // Интерактивная карта: корень — рамка, Leaflet живёт в __canvas, поверх — кнопки масштаба.
  &--interactive {
    position: relative;
    overflow: hidden;
  }

  &__canvas {
    width: 100%;
    height: 100%;
    background: var(--registry-divider);
    font-family: var(--font-base);

    &:focus-visible { @include focus-ring(3px, -3px); }
  }

  &__zoom {
    position: absolute;
    top: 14px;
    left: 14px;
    // Над слоями Leaflet (панели и элементы управления у него до z-index 1000).
    z-index: 1000;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 14px;
    background: rgb(var(--white-rgb) / .97);
    box-shadow: 0 4px 14px rgb(var(--slate-25-rgb) / .2);
  }

  &__zoom-button {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--ink);

    & + & { border-top: 1px solid var(--objects-border); }

    &:not(:disabled) {
      @include pressed { background: var(--orange-96); }
    }

    &:focus-visible { @include focus-ring(3px, -3px); }

    &:disabled {
      color: var(--slate-62);
      cursor: default;
    }
  }

  &__zoom-icon {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
  }
}
</style>

<style lang="scss">
// НЕ scoped: маркер создаёт Leaflet (L.divIcon), scoped-стили до этой разметки не доходят.
.location-map__pin {
  border: 0;
  background: transparent;
  filter: drop-shadow(0 3px 4px rgb(var(--slate-31-rgb) / .37));
}

.location-map__pin-icon {
  width: 100%;
  height: 100%;
}

// Карточка водоисточника (L.popup): поверх leaflet.css — шрифт и цвета приложения.
.location-map__popup {
  font-family: var(--font-base);

  .leaflet-popup-content-wrapper {
    border-radius: 12px;
    box-shadow: 0 6px 18px rgb(var(--slate-20-rgb) / .2);
  }

  .leaflet-popup-content {
    margin: 10px 14px;
    color: var(--ink);
    font-size: 13px;
    line-height: 1.35;
  }

  // Кнопка «×» Leaflet: область касания под палец.
  .leaflet-popup-close-button {
    width: 32px;
    height: 32px;
    color: var(--slate-47);
    font-size: 22px;
    line-height: 30px;
  }
}

.location-map__popup-title {
  padding-right: 18px;
  font-size: 15px;
  font-weight: 750;
}

.location-map__popup-status {
  margin-top: 2px;
  font-weight: 650;

  &--tone-good { color: var(--green-40); }
  &--tone-bad { color: var(--orange-45); }
  &--tone-water { color: var(--blue-40); }
}

.location-map__popup-address {
  margin-top: 4px;
  color: var(--slate-47);
}

</style>
