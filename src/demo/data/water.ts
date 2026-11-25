import type { LatLng } from '../../types';
import type { WaterObject } from '../../api/types';

// Водоисточники и пожарные гидранты района выезда ПСЧ-207(с) (Серебряные Пруды).
export const WATER_AREA_CENTER: LatLng = [54.46403, 38.72685];

export const waterObjects: WaterObject[] = [
  { id: 'h-81', type: 'hydrant', condition: 'bad', lat: 54.46403, lng: 38.72685,
    address: '142970, Московская обл., пгт. Серебряные Пруды, ул. Южная, д. 10', kind: 'Т-100', number: '81', unit: 'ПСЧ-207(с)' },
  { id: 'h-82', type: 'hydrant', condition: 'good', lat: 54.46572, lng: 38.72280,
    address: '142970, Московская обл., пгт. Серебряные Пруды, ул. Школьная, д. 8', kind: 'Т-100', number: '82', unit: 'ПСЧ-207(с)' },
  { id: 'h-83', type: 'hydrant', condition: 'good', lat: 54.46241, lng: 38.72124,
    address: '142970, Московская обл., пгт. Серебряные Пруды, ул. Советская, д. 24', kind: 'Т-125', number: '83', unit: 'ПСЧ-207(с)' },
  { id: 'h-84', type: 'hydrant', condition: 'good', lat: 54.46534, lng: 38.73268,
    address: '142970, Московская обл., пгт. Серебряные Пруды, ул. Центральная, д. 15', kind: 'Т-100', number: '84', unit: 'ПСЧ-207(с)' },
  { id: 'h-85', type: 'hydrant', condition: 'bad', lat: 54.46280, lng: 38.73392,
    address: '142970, Московская обл., пгт. Серебряные Пруды, ул. Луговая, д. 3', kind: 'Т-80', number: '85', unit: 'ПСЧ-207(с)' },
  { id: 'w-1', type: 'source', condition: 'water', lat: 54.46370, lng: 38.73480,
    address: '142970, Московская обл., пгт. Серебряные Пруды, ул. Садовая, д. 2', kind: 'Водоём', number: 'В-014', unit: 'ПСЧ-207(с)' },
  { id: 'w-2', type: 'source', condition: 'water', lat: 54.46225, lng: 38.72540,
    address: '142970, Московская обл., пгт. Серебряные Пруды, ул. Прудная, д. 7', kind: 'Пруд', number: 'В-015', unit: 'ПСЧ-207(с)' },
  { id: 'w-3', type: 'source', condition: 'water', lat: 54.46607, lng: 38.72998,
    address: '142970, Московская обл., пгт. Серебряные Пруды, ул. Почтовая, д. 4', kind: 'Резервуар', number: 'В-016', unit: 'ПСЧ-207(с)' },
];
