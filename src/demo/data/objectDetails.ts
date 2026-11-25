import type { ObjectContact, ObjectDetail, ObjectPeopleCheck, WaterObject } from '../../api/types';

// Полная карточка объекта защиты. В прототипе есть только у ООО «АБ Инжиниринг» (№ 1);
// для остальных объектов демо-сервер отвечает 404, и фронт показывает сводку из строки реестра (demo/server.ts).
export const objectDetails: Record<number, ObjectDetail> = {
  1: {
    id: 1,
    name: 'ООО АБ Инжиниринг',
    type: 'Складские здания',
    state: 'Эксплуатируется',
    address: 'Щёлково, ул. Заречная д.151',
    location: [55.9250, 38.0100],
    fireRank: '4',
    fpo: 'Ф5.2',
    areaM2: 0,
    heightM: 0,
    floors: 0,
    fireResistance: 'II',
    residentialRooms: null,
    nonResidentialRooms: null,
    entrances: null,
    elevators: null,
    freightElevator: false,
    hasAupt: false,
    hasAps: false,
    automationType: null,
    district: '44 ПСЧ 37 ПСО',
    nearestStationKm: 4.4,
    hasPoo: false,
    garrison: 'Щёлковский МПСГ',
    owner: 'Частная компания',
    nightStay: false,
    note: 'Складской комплекс. Класс опасности — IV. Доступ на территорию по пропускам.',
  },
};

export const objectContacts: Record<number, ObjectContact[]> = {
  1: [{ name: 'Руководитель', phone: '8 (496) 123-45-67', note: null, isPriority: false }],
};

export const objectPeopleChecks: Record<number, ObjectPeopleCheck[]> = {
  1: [{ checkedAt: null, nightStay: false, total: null, lowMobility: null }],
};

// Водоисточники вокруг ООО «АБ Инжиниринг» (Щёлково, ул. Заречная). Последний — дальше 500 м:
// демо-сервер, как бэкенд, его отсекает.
const ZARECHNAYA: [number, number] = [55.9250, 38.0100];
export const objectWaterObjects: Record<number, WaterObject[]> = {
  1: ([
    ['obj1-h-1', 'hydrant', 'good', 0.0012, -0.0021, 'ул. Заречная, д. 147', 'Т-100', 'Г-412'],    // ≈ 180 м
    ['obj1-h-2', 'hydrant', 'bad', -0.0016, 0.0019, 'ул. Заречная, д. 155', 'Т-100', 'Г-413'],     // ≈ 210 м
    ['obj1-h-3', 'hydrant', 'good', 0.0027, 0.0034, 'ул. Фабричная, д. 6', 'Т-125', 'Г-418'],      // ≈ 360 м
    ['obj1-h-4', 'hydrant', 'good', -0.0031, -0.0040, 'ул. Заречная, д. 139', 'Т-80', 'Г-409'],    // ≈ 410 м
    ['obj1-w-1', 'source', 'water', 0.0006, 0.0052, 'ул. Заречная, д. 153, территория склада', 'Резервуар', 'В-032'], // ≈ 330 м
    ['obj1-w-2', 'source', 'water', -0.0024, 0.0008, 'р. Клязьма, пирс у пешеходного моста', 'Пирс', 'В-031'], // ≈ 270 м
    ['obj1-h-5', 'hydrant', 'good', 0.0068, -0.0075, 'ул. Талсинская, д. 2', 'Т-100', 'Г-401'],    // ≈ 890 м
  ] as const).map(([id, type, condition, dLat, dLng, street, kind, number]): WaterObject => ({
    id, type, condition, kind, number,
    lat: ZARECHNAYA[0] + dLat,
    lng: ZARECHNAYA[1] + dLng,
    address: `141100, Московская обл., г. Щёлково, ${street}`,
    unit: '44 ПСЧ 37 ПСО',
  })),
};
