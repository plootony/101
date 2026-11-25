<script setup lang="ts">
/**
 * Карта водоисточников на Leaflet + тайлы OpenStreetMap.
 * Интерфейс (пропсы, событие select, zoomIn/zoomOut) — types.ts; снаружи используется через MapView.
 * Без сети при запуске показывается запасная схема OfflineScheme.
 */
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { WaterObject } from '../../api/types';
import { OSM_ATTRIBUTION, OSM_TILE_URL } from '../../config/map';
import { incidentMarkerClass, incidentPinHtml, markerClass, markerPinHtml, waterTitle } from './mapIcons';
import { sameLatLng } from '../../utils/geo';
import { useOnline } from '../../composables/useOnline';
import OfflineScheme from './OfflineScheme.vue';
import { waterMapDefaults, type WaterMapEmits, type WaterMapProps } from './types';

const props = withDefaults(defineProps<WaterMapProps>(), waterMapDefaults);
const emit = defineEmits<WaterMapEmits>();

// Признак сети — общий с запросами данных (onlineManager): «Нет сети» в демо-панели действует и на карту.
const online = useOnline();
const state = ref<'ready' | 'offline'>(online.value ? 'ready' : 'offline');
const tileError = ref(false);
const host = ref<HTMLElement | null>(null);
const offline = ref<InstanceType<typeof OfflineScheme> | null>(null);
const currentZoom = ref(props.zoom);

const map = shallowRef<L.Map | null>(null);
const markers = new Map<string, L.Marker>();
let circle: L.Circle | null = null;
let incidentMarker: L.Marker | null = null;
let tiles: L.TileLayer | null = null;
let resizeObserver: ResizeObserver | null = null;

// Размер иконки совпадает с размером пина в стилях map-marker (50 / 38 px),
// иначе пин вылезает за иконку и его центр смещается относительно координаты.
function markerIcon(obj: WaterObject) {
  const size = props.wide ? 50 : 38;
  return L.divIcon({
    className: markerClass(obj, props.wide),
    html: markerPinHtml(obj),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/**
 * Маркеры водоисточников по списку объектов. Список приходит с сервера и может прийти позже карты
 * или обновиться: лишние маркеры снимаем, новые добавляем, изменённые пересоздаём.
 */
function syncMarkers() {
  const m = map.value;
  if (!m) return;
  const next = new Map(props.objects.map(o => [o.id, o]));
  for (const [id, marker] of markers) {
    if (!next.has(id)) { marker.remove(); markers.delete(id); }
  }
  for (const obj of props.objects) {
    const label = `${waterTitle(obj)}: ${obj.address}`;
    const old = markers.get(obj.id);
    if (old) {
      const at = old.getLatLng();
      if (at.lat === obj.lat && at.lng === obj.lng && old.options.title === label && old.options.icon?.options.className === markerClass(obj, props.wide)) continue;
      old.remove();
    }
    const marker = L.marker([obj.lat, obj.lng], { icon: markerIcon(obj), keyboard: true, title: label, alt: label }).addTo(m);
    marker.on('click', () => emit('select', obj.id));
    // Leaflet создаёт div с tabindex: даём ему роль кнопки, чтобы aria-pressed (выбран) читался диктором.
    const el = marker.getElement();
    el?.setAttribute('role', 'button');
    el?.setAttribute('aria-label', label);
    markers.set(obj.id, marker);
  }
  syncSelection();
}

function syncSelection() {
  for (const [id, marker] of markers) {
    const active = id === props.selectedId;
    // Выбранный маркер оформляется по aria-pressed (см. map-marker в MapView.vue).
    marker.getElement()?.setAttribute('aria-pressed', String(active));
    marker.setZIndexOffset(active ? 700 : 0);
  }
}

function syncCircle() {
  if (!circle) return;
  const [color, fillColor] = props.radiusColors;
  circle.setRadius(props.radius);
  circle.setStyle({ color, fillColor });
}

/**
 * Маркер места происшествия и круг радиуса. Место может уточниться или смениться вместе с выездом —
 * тогда переносим маркер и круг, а не оставляем старую точку.
 */
function syncIncident() {
  const m = map.value;
  if (!m) return;
  if (!props.incident) {
    incidentMarker?.remove(); incidentMarker = null;
    circle?.remove(); circle = null;
    return;
  }
  if (incidentMarker && circle) {
    incidentMarker.setLatLng(props.incident);
    circle.setLatLng(props.incident);
    return;
  }
  const size = props.wide ? 37 : 31;
  incidentMarker = L.marker(props.incident, {
    icon: L.divIcon({
      className: incidentMarkerClass(props.wide),
      html: incidentPinHtml('Место происшествия'),
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    }),
    interactive: false,
    keyboard: false,
    zIndexOffset: 1000,
  }).addTo(m);
  const [color, fillColor] = props.radiusColors;
  circle = L.circle(props.incident, {
    radius: props.radius, color, fillColor, fillOpacity: 0.1, weight: 2, interactive: false,
  }).addTo(m);
}

function init() {
  if (!host.value || map.value) return;
  if (!online.value) { state.value = 'offline'; return; }
  state.value = 'ready';
  const m = L.map(host.value, {
    zoomControl: false,
    attributionControl: true,
    minZoom: props.minZoom,
    maxZoom: props.maxZoom,
    zoomSnap: 1,
    zoomDelta: 1,
    fadeAnimation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  }).setView(props.center, props.zoom);
  m.attributionControl.setPrefix(false);

  tiles = L.tileLayer(OSM_TILE_URL, { maxZoom: 19, attribution: OSM_ATTRIBUTION, keepBuffer: 2 }).addTo(m);
  tiles.on('tileerror', () => { tileError.value = true; });
  tiles.on('tileload', () => { tileError.value = false; });

  m.on('zoomend', () => { currentZoom.value = m.getZoom(); });
  map.value = m;
  syncIncident();
  syncMarkers();

  // Холст масштабируется, а диалоги появляются с анимацией — пересчитываем размер карты.
  resizeObserver = new ResizeObserver(() => m.invalidateSize({ pan: false }));
  resizeObserver.observe(host.value);
  requestAnimationFrame(() => m.invalidateSize({ pan: false }));
}

/**
 * Связь вернулась: карту без сети создаём заново, а плитки, не загрузившиеся без связи, запрашиваем
 * повторно — сам Leaflet их не перезапрашивает, и на карте остаются дыры до сдвига или масштаба.
 */
function retry() {
  if (!online.value) return;
  if (state.value === 'offline') init();
  else if (tileError.value) tiles?.redraw();
}

watch(online, value => { if (value) retry(); });
watch(() => props.objects, syncMarkers);
watch(() => props.selectedId, syncSelection);
watch(() => [props.radius, props.radiusColors], syncCircle);
watch(() => props.incident, (next, prev) => { if (!sameLatLng(next, prev)) syncIncident(); });
watch(() => props.center, (next, prev) => {
  if (!sameLatLng(next, prev)) map.value?.panTo(next, { animate: false });
});

onMounted(init);
onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  map.value?.remove();
  map.value = null;
  markers.clear();
  incidentMarker = null;
  circle = null;
  tiles = null;
});

function zoomBy(delta: number) {
  if (state.value !== 'ready') {
    if (delta > 0) offline.value?.zoomIn(); else offline.value?.zoomOut();
    return;
  }
  if (delta > 0) map.value?.zoomIn(1); else map.value?.zoomOut(1);
}
const canZoomIn = computed(() => state.value === 'ready' ? currentZoom.value < props.maxZoom : (offline.value?.canZoomIn ?? false));
const canZoomOut = computed(() => state.value === 'ready' ? currentZoom.value > props.minZoom : (offline.value?.canZoomOut ?? false));

defineExpose({ zoomIn: () => zoomBy(1), zoomOut: () => zoomBy(-1), canZoomIn, canZoomOut });
</script>

<template>
  <div class="osm-map" :class="{ 'osm-map--compact': !wide }">
    <div v-show="state === 'ready'" ref="host" class="osm-map__canvas" />
    <template v-if="state === 'offline'">
      <OfflineScheme
        ref="offline"
        :center="incident ?? center"
        :objects="objects"
        :selected-id="selectedId"
        :incident="Boolean(incident)"
        :radius="radius"
        :wide="wide"
        @select="id => emit('select', id)"
      />
      <button type="button" class="osm-map__status osm-map__status--action" @click="retry">Нет сети · показана схема · повторить</button>
    </template>
    <!-- Связь пропала, когда карта уже была загружена: показанные плитки остаются, новые не догрузятся. -->
    <div v-else-if="!online" class="osm-map__status" role="status">Нет сети · показана загруженная часть карты</div>
    <div v-else-if="tileError" class="osm-map__status" role="status">Карта загружается с перебоями: проверьте связь</div>
  </div>
</template>

<style lang="scss" scoped>
// Корень заполняет контейнер потребителя (размер задаёт он). isolation: слои Leaflet (z-index 400–1000)
// не выходят за пределы карты и не перекрывают элементы потребителя.
// Оформление DOM, который создаёт Leaflet (атрибуция), — в styles/libs/_leaflet.scss, маркеры — в MapView.vue.
.osm-map {
  position: absolute;
  inset: 0;
  isolation: isolate;

  &__canvas {
    position: absolute;
    inset: 0;
    background: var(--registry-divider);
    font-family: var(--font-base);
  }

  &__status {
    position: absolute;
    top: 11px;
    left: 11px;
    z-index: 810;
    max-width: 260px;
    padding: 7px 10px;
    border: 1px solid var(--objects-border);
    border-radius: 8px;
    background: rgb(var(--white-rgb) / .95);
    box-shadow: 0 2px 8px rgb(var(--slate-20-rgb) / .09);
    color: var(--muted);
    font-size: 11px;
    font-weight: 600;
    text-align: left;
  }

  &__status--action {
    @include pressed {
      background: var(--orange-96);
      color: var(--orange-45);
    }
  }

  &--compact &__status {
    max-width: 160px;
    padding: 5px 7px;
    font-size: 9px;
  }
}
</style>
