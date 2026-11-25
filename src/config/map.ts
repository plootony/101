// Карты — OpenStreetMap (Leaflet), ключ не нужен.

/** Тайлы OpenStreetMap (официальный сервер — только для разработки и пилота, см. ТЗ). */
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

// ---- Масштабы и радиусы карт ----

/** Карта водоисточников боевого выезда. */
export const MISSION_MIN_ZOOM = 11;
export const MISSION_MAX_ZOOM = 19;
/** Радиусы доступности вокруг места происшествия, м. Водоисточники запрашиваются в наибольшем. */
export const MISSION_RADII = [500, 1000, 1500] as const;
export type MissionRadius = (typeof MISSION_RADII)[number];
export const MISSION_SEARCH_RADIUS_M: MissionRadius = 1500;
export const RADIUS_COLORS: Record<MissionRadius, [stroke: string, fill: string]> = {
  500: ['#ffb045', '#ffce7c'],
  1000: ['#ff7b16', '#ffab55'],
  1500: ['#e94b32', '#ff8836'],
};

/** Водоисточники вокруг объекта защиты (карта в карточке объекта), м. */
export const OBJECT_WATER_RADIUS_M = 500;

/** Реестр водоисточников. */
export const WATER_MIN_ZOOM = 12;
export const WATER_MAX_ZOOM = 19;
