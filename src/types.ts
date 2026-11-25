export type LatLng = [lat: number, lng: number];

/** incident — активный выезд (карточка, журнал и реестры); normal — штатный режим, только реестры. */
export type IncidentMode = 'incident' | 'normal';
export type Screen = 'start' | 'registry';
export type TabId = 'home' | 'trips' | 'water' | 'roads' | 'objects';
