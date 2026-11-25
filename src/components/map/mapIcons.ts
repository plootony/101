// SVG-иконки маркеров и статусов из прототипа (статичные строки, без пользовательских данных).
import type { TripStatus, WaterCondition, WaterObject } from '../../api/types';

export const hydrantSvg = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 4a4 4 0 0 1 8 0v2h2v5h-2v3h5v-3h4v10h-4v-3h-5v8h4v3H8v-3h4v-8H7v3H3V11h4v3h5v-3h-2V6h2V4Zm4-1a2 2 0 0 0-2 2v1h4V5a2 2 0 0 0-2-2Zm-3 8v13h6V11h-6Z"/></svg>';
export const sourceSvg = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2C13 7 7 13 7 19a9 9 0 1 0 18 0C25 13 19 7 16 2Zm0 24a7 7 0 0 1-7-7c0-3 3-8.2 7-13.1 4 4.9 7 10.1 7 13.1a7 7 0 0 1-7 7Z"/><path d="M12.5 20.5c.5 2.3 2.2 3.4 4.4 3.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export const incidentPinSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 19V9.5c0-1.5 1-2.5 2.5-2.5h3c1.5 0 2.5 1 2.5 2.5V19M6 19h12M9 4h6M12 4v3M5 11h14M4 9.5V13m16-3.5V13M10 13h4"/></svg>';
export const offlineIncidentSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-9 8-14A8 8 0 0 0 4 8c0 5 8 14 8 14Z" fill="#ec162a" stroke="white" stroke-width="1.5"/><circle cx="12" cy="8.5" r="3.2" fill="white"/></svg>';

/** Иконка с BEM-классом: для разметки, которую создаёт JS (маркеры карт), куда scoped-стили не доходят. */
export function withClass(svg: string, className: string): string {
  return svg.replace('<svg ', `<svg class="${className}" `);
}

/**
 * Разметка маркеров карт (блок `map-marker`, стили — в MapView.vue). Маркеры создаёт JS
 * (L.divIcon в OsmMap), а не шаблон Vue.
 */
export function markerClass(obj: WaterObject, wide: boolean): string {
  return `map-marker map-marker--tone-${obj.condition}${wide ? '' : ' map-marker--compact'}`;
}
export function markerPinHtml(obj: WaterObject): string {
  return `<span class="map-marker__pin">${withClass(obj.type === 'hydrant' ? hydrantSvg : sourceSvg, 'map-marker__icon')}</span>`;
}
export function incidentMarkerClass(wide: boolean): string {
  return `map-marker map-marker--incident${wide ? '' : ' map-marker--compact'}`;
}
export function incidentPinHtml(title?: string): string {
  const attr = title ? ` title="${title}"` : '';
  return `<span class="map-marker__incident"${attr}>${withClass(incidentPinSvg, 'map-marker__incident-icon')}</span>`;
}

export const statusSvg: Record<WaterCondition, string> = {
  bad: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 2.9a2 2 0 0 1 3.4 0l9 15.4a2 2 0 0 1-1.7 3H3a2 2 0 0 1-1.7-3l9-15.4Z"/><path d="M12 8.5v5.8m0 3v.15" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>',
  good: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m7 12 3.2 3.2 6.8-7" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  water: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C9 7 5 12.3 5 16a7 7 0 0 0 14 0c0-3.7-4-9-7-14Z"/><path d="M9 17a3 3 0 0 0 3 3" fill="none" stroke="white" stroke-width="1.7" stroke-linecap="round"/></svg>',
};
export const statusText: Record<WaterCondition, string> = { bad: 'Неисправно', good: 'Исправно', water: 'Доступен' };

export const tripStatusSvg: Record<TripStatus, string> = {
  'Завершено': '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#858b95"/><path d="m4.7 8 2.2 2.3 4.4-4.5" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  'Прибытие': '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.1a5.25 5.25 0 0 0-5.25 5.25C2.75 10.2 8 15 8 15s5.25-4.8 5.25-8.65A5.25 5.25 0 0 0 8 1.1Z" fill="currentColor"/><circle cx="8" cy="6.3" r="1.7" fill="white"/></svg>',
  'В пути': '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="4" cy="3" r="1.7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13" r="1.7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 5.5v1.2c0 2 8 .2 8 2.7v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

/** Название объекта на карте и в карточке. */
export function waterTitle(obj: Pick<WaterObject, 'type'>): string {
  return obj.type === 'hydrant' ? 'Пожарный гидрант' : 'Водоисточник';
}
