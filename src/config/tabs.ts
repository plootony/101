import type { IncidentMode, TabId } from '../types';

export interface TabDef { id: TabId; label: [string, string]; alert?: boolean }

const ALL: Record<TabId, TabDef> = {
  home: { id: 'home', label: ['Карточка', 'боевого выезда'], alert: true },
  trips: { id: 'trips', label: ['Реестр', 'боевых выездов'] },
  water: { id: 'water', label: ['Реестр', 'водоисточников'] },
  roads: { id: 'roads', label: ['Журнал', 'перекрытых проездов'] },
  objects: { id: 'objects', label: ['Реестр', 'объектов защиты'] },
};

const REGISTRIES = [ALL.trips, ALL.water, ALL.roads, ALL.objects];

/**
 * Набор вкладок по режимам. На выезде — карточка и все реестры (журнал выезда открывается кнопкой
 * с карточки, своей вкладки у него нет); в штатном режиме — только реестры («1538 неактив»).
 */
export const TABS_BY_MODE: Record<IncidentMode, TabDef[]> = {
  incident: [ALL.home, ...REGISTRIES],
  normal: REGISTRIES,
};
