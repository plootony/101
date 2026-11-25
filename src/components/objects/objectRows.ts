// Строки карточки объекта защиты: подписи — на фронте, значения — из ObjectDetail (API).
import type { ObjectDetail } from '../../api/types';
import { DASH, formatNumber, orDash, yesNo } from '../../utils/format';

export interface InfoRowData { key: string; value: string }

/** Плашка ранга под заголовком. */
export const rankBadge = (d: ObjectDetail) => `Ранг пожара: ${orDash(d.fireRank)}`;

export function objectMetrics(d: ObjectDetail) {
  return [
    { value: orDash(d.areaM2), label: 'Площадь' },
    { value: orDash(d.heightM), label: 'Высота' },
    { value: orDash(d.floors), label: 'Этажность' },
    { value: orDash(d.fireResistance), label: 'Степень\nогнестойкости' },
  ];
}

export const mainParams = (d: ObjectDetail): InfoRowData[] => [
  { key: 'Класс ФПО', value: orDash(d.fpo) },
  { key: 'Кол-во жилых помещений', value: orDash(d.residentialRooms) },
  { key: 'Кол-во нежилых помещений', value: orDash(d.nonResidentialRooms) },
  { key: 'Подъезды', value: orDash(d.entrances) },
  { key: 'Кол-во лифтов', value: orDash(d.elevators) },
  { key: 'Наличие лифта для транспортировки', value: yesNo(d.freightElevator) },
];

export const fireParams = (d: ObjectDetail): InfoRowData[] => [
  { key: 'Наличие АУПТ', value: yesNo(d.hasAupt) },
  { key: 'Наличие АПС', value: yesNo(d.hasAps) },
  { key: 'Вид пожарной автоматики', value: orDash(d.automationType) },
];

export const locationRows = (d: ObjectDetail): InfoRowData[] => [
  { key: 'Район выезда подразделения', value: orDash(d.district) },
  { key: 'Расстояние до ближайшей ПСЧ, км', value: d.nearestStationKm === null ? DASH : formatNumber(d.nearestStationKm) },
];

export const extraRows = (d: ObjectDetail): InfoRowData[] => [
  { key: 'Ранг пожара', value: orDash(d.fireRank) },
  { key: 'Наличие ПОО', value: yesNo(d.hasPoo) },
  { key: 'Местный гарнизон', value: orDash(d.garrison) },
  { key: 'Собственник', value: orDash(d.owner) },
  { key: 'Ночное пребывание людей', value: yesNo(d.nightStay) },
];

export const peopleRows = (d: ObjectDetail): InfoRowData[] => [
  { key: 'Ночное пребывание людей', value: yesNo(d.nightStay) },
];
