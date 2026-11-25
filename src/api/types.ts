// Типы данных API (контракт с бэкендом — docs/API.md).
// Даты и время — строки ISO 8601 со смещением (например, «2026-03-25T12:34:00+03:00»),
// форматирование для экрана — utils/format.ts. Неизвестное значение — null (на экране «–»).
import type { IncidentMode, LatLng } from '../types';

/** Страница списка. Номер страницы — с 1. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface PageParams { page: number; pageSize: number }
export type SortDirection = 'asc' | 'desc';

// ---- Сессия ----

export interface UserUnit {
  id: string;
  /** «ПСЧ-302 (16)» */
  name: string;
}
export interface CurrentUser {
  id: string;
  /** «Иванов П.А.» */
  shortName: string;
  unit: UserUnit;
}
/** Что показывать пользователю сейчас. Режим решает бэкенд, фронт только отображает. */
export interface SessionState {
  mode: IncidentMode;
  /** Активный боевой выезд (для mode = incident). */
  incidentId: string | null;
}

// ---- Боевой выезд ----

export interface Incident {
  id: string;
  /** «БВ-90 ПСЧ 16 ПСО» */
  code: string;
  /** Момент вызова — от него идёт таймер «С момента вызова». */
  calledAt: string;
  createdAt: string;
  type: string;
  rank: string | null;
  event: string;
  address: string;
  location: LatLng;
  applicantPhone: string | null;
  areaM2: number | null;
  crewCount: number | null;
  vehicleCount: number | null;
  /** Время ликвидации, «чч:мм:сс». */
  extinguishTime: string | null;
  status: string;
  isErroneous: boolean;
  unit: string;
}

export interface IncidentEvent {
  at: string;
  title: string;
  detail: string;
}

/** Таблица сведений выезда: заголовки колонок и строки (значения уже готовы к показу). */
export interface ReactionTable {
  columns: string[];
  rows: string[][];
}
export type ReactionSection =
  | 'tech' | 'crew' | 'objects' | 'steps' | 'agents' | 'followup' | 'auxiliary' | 'services';
/** null — сведений нет («Нет данных»). */
export type IncidentReaction = Record<ReactionSection, ReactionTable | null>;

// ---- Водоисточники ----

export type WaterCondition = 'good' | 'bad' | 'water';
export interface WaterObject {
  id: string;
  type: 'hydrant' | 'source';
  condition: WaterCondition;
  lat: number;
  lng: number;
  address: string;
  kind: string;
  number: string;
  unit: string;
}
/** Район выезда подразделения: центр карты и водоисточники. */
export interface WaterArea {
  center: LatLng;
  objects: WaterObject[];
}

// ---- Реестр боевых выездов ----

export type TripStatus = 'Завершено' | 'Прибытие' | 'В пути';
export type TripPeriod = 'all' | 'today' | 'yesterday' | 'week';
export interface Trip {
  id: number;
  startedAt: string;
  status: TripStatus;
  type: string;
  rank: string | null;
  /** Время ликвидации, «чч:мм». */
  duration: string | null;
  unit: string;
  address: string;
}
export interface TripQuery extends PageParams {
  period: TripPeriod;
  unit: string | null;
  status: TripStatus | null;
  search: string;
  sort: SortDirection;
}
export interface TripFilters { units: string[] }

// ---- Журнал перекрытых проездов ----

export interface RoadPerson { name: string; role: string }
export interface RoadClosure {
  id: number;
  startedAt: string;
  source: string;
  phone: string | null;
  address: string;
  acknowledged: RoadPerson[];
  status: string;
  /** Плановое открытие. */
  openingAt: string | null;
}
export interface RoadQuery extends PageParams {
  status: string | null;
  search: string;
  sort: SortDirection;
}
export interface RoadFilters { statuses: string[] }

// ---- Реестр объектов защиты ----

export interface ProtectedObject {
  id: number;
  name: string;
  type: string;
  address: string;
  state: string;
  guarded: boolean;
  people: number | null;
  fireRank: string | null;
  floors: number | null;
  gas: boolean;
  /** Напряжение электроснабжения, В. */
  power: string | null;
  /** Класс функциональной пожарной опасности (СП 1.13130, ст. 32 123-ФЗ), например «Ф1.3». */
  fpo: string | null;
}
export interface ObjectQuery extends PageParams {
  state: string | null;
  type: string | null;
  fpo: string | null;
  guarded: boolean | null;
  gas: boolean | null;
  search: string;
  /** null — порядок по номеру. */
  sort: SortDirection | null;
}
export interface ObjectFilters { states: string[]; types: string[]; fpo: string[] }

export interface ObjectDetail {
  id: number;
  name: string;
  type: string;
  state: string;
  address: string;
  location: LatLng;
  fireRank: string | null;
  fpo: string | null;
  areaM2: number | null;
  heightM: number | null;
  floors: number | null;
  /** Степень огнестойкости, «II». */
  fireResistance: string | null;
  residentialRooms: number | null;
  nonResidentialRooms: number | null;
  entrances: number | null;
  elevators: number | null;
  freightElevator: boolean | null;
  hasAupt: boolean | null;
  hasAps: boolean | null;
  automationType: string | null;
  /** Район выезда подразделения. */
  district: string | null;
  nearestStationKm: number | null;
  hasPoo: boolean | null;
  garrison: string | null;
  owner: string | null;
  nightStay: boolean | null;
  note: string | null;
}
export interface ObjectContact {
  name: string;
  phone: string | null;
  note: string | null;
  isPriority: boolean;
}
/** Проверка количества людей на объекте (вкладка «Журнал людей»). */
export interface ObjectPeopleCheck {
  checkedAt: string | null;
  nightStay: boolean;
  total: number | null;
  lowMobility: number | null;
}
/** Пожар на объекте (вкладка «История»). */
export interface ObjectFire {
  at: string;
  rank: string | null;
  areaM2: number | null;
  dead: number;
  injured: number;
  rescued: number;
}
export interface ObjectAttachment {
  id: string;
  name: string;
  url: string;
  sizeBytes: number;
}
