import type { LatLng } from '../../types';
import type { WaterObject } from '../../api/types';

/** Интерфейс карты водоисточников (OsmMap, снаружи — через MapView). */
export interface WaterMapProps {
  center: LatLng;
  zoom: number;
  minZoom: number;
  maxZoom: number;
  objects: WaterObject[];
  selectedId?: string | null;
  /** Место происшествия: маркер + круг радиуса. */
  incident?: LatLng | null;
  radius?: number;
  radiusColors?: [stroke: string, fill: string];
  /** Крупные маркеры (расширенная карта) или мелкие (мини-карта). */
  wide?: boolean;
}

/** События карт водоисточников. */
export interface WaterMapEmits {
  /** Выбран маркер объекта. */
  select: [id: string];
}

/** Методы, которые карта отдаёт наружу через ref (OsmMap; MapView пробрасывает их). */
export interface WaterMapApi {
  zoomIn: () => void;
  zoomOut: () => void;
  canZoomIn: boolean;
  canZoomOut: boolean;
}

export const waterMapDefaults = {
  selectedId: null,
  incident: null,
  radius: 1500,
  radiusColors: (): [string, string] => ['#e94b32', '#ff8836'],
  wide: true,
};
