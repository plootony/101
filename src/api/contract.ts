// Контракт источника данных. Две реализации с одинаковым поведением:
//   httpApi (api/httpApi.ts) — бэкенд по REST, docs/API.md;
//   demoApi (demo/server.ts) — демо-данные в памяти, только в демо-сборке.
// Компоненты не знают, какая реализация подключена: они работают через запросы (src/queries).
import type {
  CurrentUser, Incident, IncidentEvent, IncidentReaction, ObjectAttachment, ObjectContact, ObjectDetail,
  ObjectFilters, ObjectFire, ObjectPeopleCheck, ObjectQuery, Page, PageParams, ProtectedObject, RoadClosure,
  RoadFilters, RoadQuery, SessionState, Trip, TripFilters, TripQuery, WaterArea, WaterObject,
} from './types';

export interface AuthApi {
  /**
   * Начать вход через ЕСИА. В бою — переход на страницу Госуслуг (через бэкенд), поэтому промис
   * может не завершиться: страница уходит. Возврат — на `returnTo` с одноразовым кодом.
   */
  start(returnTo: string): Promise<void>;
  /** Обменять одноразовый код из адреса возврата на сессию. */
  complete(code: string): Promise<void>;
  logout(): Promise<void>;
}

export interface Api {
  auth: AuthApi;
  session: {
    /** Текущий пользователь; ApiError 401 — сессии нет. */
    me(signal?: AbortSignal): Promise<CurrentUser>;
    state(signal?: AbortSignal): Promise<SessionState>;
  };
  incidents: {
    get(id: string, signal?: AbortSignal): Promise<Incident>;
    events(id: string, signal?: AbortSignal): Promise<IncidentEvent[]>;
    /** Журнал пункта связи подразделения. */
    dispatchLog(id: string, signal?: AbortSignal): Promise<IncidentEvent[]>;
    reaction(id: string, signal?: AbortSignal): Promise<IncidentReaction>;
    /** Водоисточники в радиусе от места выезда. */
    waterSources(id: string, radiusM: number, signal?: AbortSignal): Promise<WaterObject[]>;
  };
  water: {
    /** Водоисточники района выезда подразделения пользователя. */
    area(signal?: AbortSignal): Promise<WaterArea>;
  };
  trips: {
    list(query: TripQuery, signal?: AbortSignal): Promise<Page<Trip>>;
    filters(signal?: AbortSignal): Promise<TripFilters>;
  };
  roads: {
    list(query: RoadQuery, signal?: AbortSignal): Promise<Page<RoadClosure>>;
    filters(signal?: AbortSignal): Promise<RoadFilters>;
  };
  objects: {
    list(query: ObjectQuery, signal?: AbortSignal): Promise<Page<ProtectedObject>>;
    filters(signal?: AbortSignal): Promise<ObjectFilters>;
    get(id: number, signal?: AbortSignal): Promise<ObjectDetail>;
    contacts(id: number, page: PageParams, signal?: AbortSignal): Promise<Page<ObjectContact>>;
    people(id: number, page: PageParams, signal?: AbortSignal): Promise<Page<ObjectPeopleCheck>>;
    fires(id: number, page: PageParams, signal?: AbortSignal): Promise<Page<ObjectFire>>;
    attachments(id: number, signal?: AbortSignal): Promise<ObjectAttachment[]>;
    /** Водоисточники в радиусе от объекта, м. */
    waterSources(id: number, radiusM: number, signal?: AbortSignal): Promise<WaterObject[]>;
  };
}
