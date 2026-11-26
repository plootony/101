import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { TABS_BY_MODE } from '../config/tabs';
import type { IncidentMode, Screen, TabId } from '../types';

const SCREENS: Screen[] = ['start', 'registry'];
const REGISTRY_HASH = '#/registry';

interface OverlayEntry {
  id: number;
  close: () => void;
  /** Закрывать только кнопкой «Назад»; при массовом закрытии (смена вкладки/режима) — просто снять со стека. */
  backOnly: boolean;
}

/**
 * Запись рабочего экрана в истории браузера. Разделы (вкладка, журнал выезда) — отдельные записи:
 * системная «Назад» возвращает в прошлый раздел. Пока открыт хоть один слой (окно, меню, панель),
 * поверх раздела лежит одна запись-заглушка (`guard`): «Назад» снимает её и закрывает верхний слой.
 * Так «Назад» работает и через мост `System101.back()`, и когда оболочка сама зовёт `webView.goBack()`.
 */
interface HistoryEntry {
  s101: { tab: TabId; log: boolean };
  /** Глубина записи от первого раздела после входа (0). */
  d: number;
  guard?: true;
}
const isEntry = (state: unknown): state is HistoryEntry => typeof state === 'object' && state !== null && 's101' in state;

export const useAppStore = defineStore('app', () => {
  const screen = ref<Screen>('start');
  const isLoggedIn = ref(false);
  const mode = ref<IncidentMode>('incident');
  const tab = ref<TabId>(TABS_BY_MODE.incident[0].id);
  /**
   * Журнал боевого выезда — вложенная страница карточки (вкладка остаётся «Карточка»).
   * Открывается кнопкой с карточки; «Назад» и вкладка «Карточка» возвращают на карточку.
   */
  const missionLogOpen = ref(false);
  /** Счётчик, по которому вкладки сбрасывают своё внутреннее состояние при входе. */
  const sessionKey = ref(0);

  const tabs = computed(() => TABS_BY_MODE[mode.value]);

  // ---- История разделов ----
  /** Глубина текущей записи истории; 0 — первый раздел после входа. */
  let depth = 0;
  /** Сколько ближайших popstate вызвали мы сами (снятие заглушки слоёв) — их пропускаем. */
  let ignorePops = 0;
  const onRegistry = () => isLoggedIn.value && screen.value === 'registry';
  const atGuard = () => isEntry(history.state) && history.state.guard === true;
  function entry(d: number, guard = false): HistoryEntry {
    return { s101: { tab: tab.value, log: missionLogOpen.value }, d, ...(guard ? { guard: true as const } : {}) };
  }
  /**
   * Записать текущий раздел: новой записью (`push`, переход пользователя) или поверх текущей
   * (смена режима бэкендом). Заглушку закрытых при переходе слоёв занимает новый раздел.
   */
  function commitSection(push: boolean) {
    if (!onRegistry()) return;
    if (atGuard()) { history.replaceState(entry(depth), '', REGISTRY_HASH); return; }
    if (push) {
      depth++;
      history.pushState(entry(depth), '', REGISTRY_HASH);
    } else {
      history.replaceState(entry(depth), '', REGISTRY_HASH);
    }
  }
  /**
   * Заглушка слоёв: есть открытые слои — есть запись-заглушка, нет — нет. Сверяем после того,
   * как отработали все наблюдатели (окно может закрыться и сразу открыться другое — «Подробнее»).
   */
  let guardSyncQueued = false;
  function syncGuard() {
    if (guardSyncQueued) return;
    guardSyncQueued = true;
    queueMicrotask(() => {
      guardSyncQueued = false;
      const want = overlays.value.length > 0 && onRegistry();
      if (want && !atGuard()) {
        depth++;
        history.pushState(entry(depth, true), '', REGISTRY_HASH);
      } else if (!want && atGuard()) {
        depth--;
        ignorePops++;
        history.back();
      }
    });
  }

  // ---- Стек открытых слоёв: «Назад» и Esc закрывают верхний ----
  const overlays = ref<OverlayEntry[]>([]);
  let overlaySeq = 0;
  function pushOverlay(close: () => void, backOnly = false): number {
    const id = ++overlaySeq;
    overlays.value.push({ id, close, backOnly });
    syncGuard();
    return id;
  }
  function removeOverlay(id: number) {
    overlays.value = overlays.value.filter(o => o.id !== id);
    syncGuard();
  }
  function closeTopOverlay(): boolean {
    const top = overlays.value.at(-1);
    if (!top) return false;
    top.close();
    removeOverlay(top.id);
    return true;
  }
  /** Закрыть все слои сверху вниз (смена вкладки, режима, экрана). */
  function closeAllOverlays(): boolean {
    const had = overlays.value.length > 0;
    while (overlays.value.length) {
      const top = overlays.value.at(-1)!;
      removeOverlay(top.id);
      if (!top.backOnly) top.close();
    }
    return had;
  }

  // ---- Навигация по экранам (hash-роутинг, как в прототипе) ----
  function readHash(): Screen {
    const raw = location.hash.startsWith('#/') ? location.hash.slice(2) : 'start';
    const s = (SCREENS as string[]).includes(raw) ? (raw as Screen) : 'start';
    return s === 'registry' && !isLoggedIn.value ? 'start' : s;
  }
  function syncFromHash() {
    const s = readHash();
    if (s !== screen.value) closeAllOverlays();
    screen.value = s;
    if (location.hash !== `#/${s}`) history.replaceState(s === 'registry' ? history.state : null, '', `#/${s}`);
  }
  function navigate(target: Screen, replace = false) {
    const s = target === 'registry' && !isLoggedIn.value ? 'start' : target;
    if (s === screen.value && location.hash === `#/${s}`) return;
    if (replace) history.replaceState({}, '', `#/${s}`);
    else history.pushState({}, '', `#/${s}`);
    syncFromHash();
  }

  /**
   * Переход по истории (системная «Назад», Esc, «Назад» в браузере). Открыт слой — закрываем верхний
   * и остаёмся в разделе; иначе показываем раздел из записи.
   */
  function onPopState() {
    if (ignorePops > 0) { ignorePops--; return; }
    const st: unknown = history.state;
    if (!isEntry(st) || !isLoggedIn.value) { syncFromHash(); return; }
    depth = st.d;
    if (screen.value !== 'registry') syncFromHash();
    if (overlays.value.length) {
      closeTopOverlay();
      // Ушли не с заглушки, а с раздела (заглушку не успели поставить) — возвращаем запись текущего раздела.
      if (st.s101.tab !== tab.value || st.s101.log !== missionLogOpen.value) commitSection(true);
      return;
    }
    const next = tabs.value.some(t => t.id === st.s101.tab) ? st.s101.tab : tabs.value[0].id;
    missionLogOpen.value = st.s101.log && next === 'home' && mode.value === 'incident';
    tab.value = next;
    // Пришли на заглушку вперёд по истории (в браузере): слоёв нет — это просто запись раздела.
    if (st.guard) history.replaceState(entry(depth), '', REGISTRY_HASH);
  }

  function selectTab(id: TabId) {
    if (!tabs.value.some(t => t.id === id)) return;
    closeAllOverlays();
    if (id === tab.value && !missionLogOpen.value) return;
    missionLogOpen.value = false;
    tab.value = id;
    commitSection(true);
  }
  function openMissionLog() {
    if (mode.value !== 'incident') return;
    closeAllOverlays();
    tab.value = 'home';
    missionLogOpen.value = true;
    commitSection(true);
  }
  /**
   * Режим сменил бэкенд. Новый выезд — сразу карточка выезда. Выезд закрылся — остаёмся в открытом
   * реестре (он есть и в штатном режиме), с карточки или журнала выезда — на первый реестр.
   * Пользователь никуда не переходил, поэтому запись истории заменяем, а не добавляем.
   */
  function setMode(next: IncidentMode) {
    if (next === mode.value) return;
    closeAllOverlays();
    missionLogOpen.value = false;
    mode.value = next;
    const keep = next === 'normal' && TABS_BY_MODE.normal.some(t => t.id === tab.value);
    if (!keep) tab.value = TABS_BY_MODE[next][0].id;
    commitSection(false);
  }
  /** Пришёл другой выезд, режим не менялся: как при начале выезда — сразу карточка. */
  function openNewIncident() {
    if (mode.value !== 'incident') return;
    closeAllOverlays();
    missionLogOpen.value = false;
    tab.value = TABS_BY_MODE.incident[0].id;
    commitSection(false);
  }

  /**
   * Вход выполнен (stores/session.ts): режим — от бэкенда. Запись стартового экрана заменяем первым
   * разделом: «Назад» не возвращает на экран входа.
   */
  function startSession(initialMode: IncidentMode) {
    isLoggedIn.value = true;
    sessionKey.value++;
    missionLogOpen.value = false;
    mode.value = initialMode;
    tab.value = TABS_BY_MODE[initialMode][0].id;
    depth = 0;
    history.replaceState(entry(0), '', REGISTRY_HASH);
    syncFromHash();
  }
  function endSession() {
    isLoggedIn.value = false;
    closeAllOverlays();
    missionLogOpen.value = false;
    mode.value = 'incident';
    tab.value = TABS_BY_MODE.incident[0].id;
    depth = 0;
    navigate('start', true);
  }
  /**
   * Системная «Назад» / Esc: закрывает верхний слой, а без слоёв возвращает в прошлый раздел.
   * В первом разделе без слоёв ничего не делает и возвращает false — тогда нативная оболочка WebView
   * решает сама, обычно сворачивает приложение (см. services/hostBridge.ts). Выход — только через меню
   * пользователя: случайное нажатие на выезде не должно сбрасывать сессию.
   */
  function back(): boolean {
    if (onRegistry() && isEntry(history.state) && depth > 0) {
      history.back();
      return true;
    }
    return closeTopOverlay();
  }

  return {
    screen, isLoggedIn, mode, tab, tabs, missionLogOpen, sessionKey, overlays,
    pushOverlay, removeOverlay, closeAllOverlays, syncFromHash, onPopState, navigate,
    selectTab, openMissionLog, setMode, openNewIncident, startSession, endSession, back, screens: SCREENS,
  };
});
