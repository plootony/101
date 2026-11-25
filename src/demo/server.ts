// Демо-сервер: реализация контракта API на данных из src/demo/data.
// Ведёт себя как бэкенд: задержка ответа, фильтры, сортировка и страницы на «сервере»,
// 401 без входа, долгая загрузка и отсутствие сети по команде с панели сценариев.
// Подключается только в демо-сборке (api/index.ts).
import { reactive } from 'vue';
import type { Api } from '../api/contract';
import { ApiError } from '../api/http';
import type { Page, PageParams, SessionState, SortDirection, TripPeriod } from '../api/types';
import { distanceM } from '../utils/geo';
import { dispatchLog, demoUser, ELAPSED_AT_OPEN_S, incident, incidentEvents, incidentWaterObjects, reaction } from './data/mission';
import { objectContacts, objectDetails, objectPeopleChecks, objectWaterObjects } from './data/objectDetails';
import { protectedObjects } from './data/objects';
import { roadClosures } from './data/roads';
import { trips } from './data/trips';
import { WATER_AREA_CENTER, waterObjects } from './data/water';

export type DemoScenario = SessionState['mode'];
/** Сеть: обычная, долгая загрузка или нет связи. */
export type DemoNetwork = 'normal' | 'slow' | 'offline';

// Демо-сессия живёт только в памяти: каждый запуск начинается со стартового экрана, а «Войти через
// Госуслуги» сразу пускает в приложение без данных. Ключ прежних версий, где сессия переживала
// перезагрузку, убираем, чтобы он не путал при отладке.
try { localStorage.removeItem('system101.demo.session'); } catch { /* без хранилища */ }

/** Состояние демо-сервера. Меняет его панель сценариев (demo/DemoPanel.vue). */
export const demoState = reactive({
  scenario: 'incident' as DemoScenario,
  network: 'normal' as DemoNetwork,
  loggedIn: false,
  /** Момент вызова активного выезда. */
  calledAt: Date.now() - ELAPSED_AT_OPEN_S * 1000,
});

export function setScenario(scenario: DemoScenario) {
  if (scenario === 'incident' && demoState.scenario !== 'incident') restartIncident();
  demoState.scenario = scenario;
}
function restartIncident() { demoState.calledAt = Date.now() - ELAPSED_AT_OPEN_S * 1000; }

/** «Сейчас» для фильтров по датам: демо-данные выездов относятся к 25.03.2026. */
const SERVER_NOW = new Date('2026-03-25T12:40:00+03:00');

// ---- Инфраструктура ответа ----

/** Задержка ответа, мс: обычная — как у настоящего сервера; долгая — чтобы рассмотреть состояния загрузки. */
const LATENCY_MS = 200;
const SLOW_LATENCY_MS = 6000;

function abortError() { return new DOMException('Запрос отменён', 'AbortError'); }

function delay(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(abortError()); return; }
    const timer = setTimeout(resolve, demoState.network === 'slow' ? SLOW_LATENCY_MS : LATENCY_MS);
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(abortError()); }, { once: true });
  });
}

/**
 * Ответ «сервера»: задержка, проверка сессии. Данные копируются, как после JSON.
 * Без сети — та же ошибка, что у HTTP-клиента (api/http.ts): запрос, ушедший до обрыва, не дождётся ответа.
 */
async function respond<T>(signal: AbortSignal | undefined, produce: () => T, { auth = true } = {}): Promise<T> {
  await delay(signal);
  if (demoState.network === 'offline') throw new ApiError(0, 'Нет связи с сервером');
  if (auth && !demoState.loggedIn) throw new ApiError(401, 'Требуется вход');
  return structuredClone(produce());
}

function paginate<T>(items: T[], { page, pageSize }: PageParams): Page<T> {
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}

const ru = (a: string, b: string) => a.localeCompare(b, 'ru', { numeric: true });
const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].sort(ru);
const contains = (text: string, search: string) => text.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru'));
/** Устойчивая сортировка по времени; при равенстве по убыванию — исходный порядок, по возрастанию — обратный. */
function byTime<T>(items: T[], at: (item: T) => string, sort: SortDirection): T[] {
  const dir = sort === 'desc' ? -1 : 1;
  return items
    .map((item, index) => ({ item, index, t: Date.parse(at(item)) }))
    .sort((a, b) => dir * (a.t - b.t) || dir * (b.index - a.index))
    .map(({ item }) => item);
}
function inPeriod(iso: string, period: TripPeriod): boolean {
  if (period === 'all') return true;
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(SERVER_NOW) - day(new Date(iso))) / 86400000);
  if (period === 'today') return days === 0;
  if (period === 'yesterday') return days === 1;
  return days >= 0 && days < 7;
}

function notFound(): never { throw new ApiError(404, 'Не найдено'); }

// ---- Реализация контракта ----

export const demoApi: Api = {
  auth: {
    // Вход через ЕСИА в демо не нужен: по кнопке сессия появляется сразу, без логина и пароля.
    start: () => respond(undefined, () => { demoState.loggedIn = true; restartIncident(); }, { auth: false }),
    complete: () => respond(undefined, () => undefined, { auth: false }),
    logout: () => respond(undefined, () => { demoState.loggedIn = false; }, { auth: false }),
  },
  session: {
    me: signal => respond(signal, () => demoUser),
    state: signal => respond(signal, () => ({
      mode: demoState.scenario,
      incidentId: demoState.scenario === 'normal' ? null : incident.id,
    })),
  },
  incidents: {
    get: (id, signal) => respond(signal, () => {
      if (id !== incident.id) notFound();
      return { ...incident, calledAt: new Date(demoState.calledAt).toISOString() };
    }),
    events: (id, signal) => respond(signal, () => (id === incident.id ? incidentEvents : notFound())),
    dispatchLog: (id, signal) => respond(signal, () => (id === incident.id ? dispatchLog : notFound())),
    reaction: (id, signal) => respond(signal, () => (id === incident.id ? reaction : notFound())),
    // Как бэкенд: только водоисточники в радиусе от места происшествия.
    waterSources: (id, radiusM, signal) => respond(signal, () => (id === incident.id
      ? incidentWaterObjects.filter(o => distanceM(incident.location, [o.lat, o.lng]) <= radiusM)
      : notFound())),
  },
  water: {
    area: signal => respond(signal, () => ({ center: WATER_AREA_CENTER, objects: waterObjects })),
  },
  trips: {
    list: (q, signal) => respond(signal, () => paginate(byTime(trips.filter(t => inPeriod(t.startedAt, q.period)
      && (!q.unit || t.unit === q.unit)
      && (!q.status || t.status === q.status)
      && contains(t.address, q.search)), t => t.startedAt, q.sort), q)),
    filters: signal => respond(signal, () => ({ units: unique(trips.map(t => t.unit)) })),
  },
  roads: {
    list: (q, signal) => respond(signal, () => paginate(byTime(roadClosures.filter(r => (!q.status || r.status === q.status)
      && contains(r.address, q.search)), r => r.startedAt, q.sort), q)),
    filters: signal => respond(signal, () => ({ statuses: unique(roadClosures.map(r => r.status)) })),
  },
  objects: {
    list: (q, signal) => respond(signal, () => {
      const rows = protectedObjects.filter(o => (!q.state || o.state === q.state)
        && (!q.type || o.type === q.type)
        && (!q.fpo || o.fpo === q.fpo)
        && (q.guarded === null || o.guarded === q.guarded)
        && (q.gas === null || o.gas === q.gas)
        && contains(o.name, q.search));
      if (q.sort) rows.sort((a, b) => (q.sort === 'asc' ? 1 : -1) * ru(a.name, b.name));
      return paginate(rows, q);
    }),
    filters: signal => respond(signal, () => ({
      states: unique(protectedObjects.map(o => o.state)),
      types: unique(protectedObjects.map(o => o.type)),
      fpo: unique(protectedObjects.map(o => o.fpo)),
    })),
    get: (id, signal) => respond(signal, () => {
      // Полная карточка есть не у всех объектов (в макете — только у № 1): для остальных 404,
      // фронт показывает сводку из строки реестра.
      return objectDetails[id] ?? notFound();
    }),
    contacts: (id, page, signal) => respond(signal, () => paginate(objectContacts[id] ?? [], page)),
    people: (id, page, signal) => respond(signal, () => paginate(objectPeopleChecks[id] ?? [], page)),
    fires: (_id, page, signal) => respond(signal, () => paginate([], page)),
    attachments: (_id, signal) => respond(signal, () => []),
    // Как бэкенд: водоисточники в радиусе от объекта.
    waterSources: (id, radiusM, signal) => respond(signal, () => {
      const at = objectDetails[id]?.location;
      return at ? (objectWaterObjects[id] ?? []).filter(o => distanceM(at, [o.lat, o.lng]) <= radiusM) : [];
    }),
  },
};
