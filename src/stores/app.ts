import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { TABS_BY_MODE } from '../config/tabs';
import type { IncidentMode, Screen, TabId } from '../types';

const SCREENS: Screen[] = ['start', 'registry'];

interface OverlayEntry {
  id: number;
  close: () => void;
  /** Закрывать только кнопкой «Назад»; при массовом закрытии (смена вкладки/режима) — просто снять со стека. */
  backOnly: boolean;
}

export const useAppStore = defineStore('app', () => {
  const screen = ref<Screen>('start');
  const isLoggedIn = ref(false);
  const mode = ref<IncidentMode>('incident');
  const tab = ref<TabId>(TABS_BY_MODE.incident[0].id);
  /**
   * Журнал боевого выезда — вложенная страница карточки (вкладка остаётся «Карточка»).
   * Открывается кнопкой с карточки; «Назад» и вкладка «Карточка» возвращают на карточку (WorkspaceScreen).
   */
  const missionLogOpen = ref(false);
  /** Счётчик, по которому вкладки сбрасывают своё внутреннее состояние при входе. */
  const sessionKey = ref(0);

  const tabs = computed(() => TABS_BY_MODE[mode.value]);

  // ---- Стек открытых слоёв: «Назад» и Esc закрывают верхний ----
  const overlays = ref<OverlayEntry[]>([]);
  let overlaySeq = 0;
  function pushOverlay(close: () => void, backOnly = false): number {
    const id = ++overlaySeq;
    overlays.value.push({ id, close, backOnly });
    return id;
  }
  function removeOverlay(id: number) {
    overlays.value = overlays.value.filter(o => o.id !== id);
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
    if (location.hash !== `#/${s}`) history.replaceState(history.state, '', `#/${s}`);
  }
  function navigate(target: Screen, replace = false) {
    const s = target === 'registry' && !isLoggedIn.value ? 'start' : target;
    if (s === screen.value && location.hash === `#/${s}`) return;
    if (replace) history.replaceState({}, '', `#/${s}`);
    else history.pushState({}, '', `#/${s}`);
    syncFromHash();
  }

  function selectTab(id: TabId) {
    if (!tabs.value.some(t => t.id === id)) return;
    closeAllOverlays();
    missionLogOpen.value = false;
    tab.value = id;
  }
  function openMissionLog() {
    if (mode.value !== 'incident') return;
    closeAllOverlays();
    tab.value = 'home';
    missionLogOpen.value = true;
  }
  /**
   * Режим сменил бэкенд. Новый выезд — сразу карточка выезда. Выезд закрылся — остаёмся в открытом
   * реестре (он есть и в штатном режиме), с карточки или журнала выезда — на первый реестр.
   */
  function setMode(next: IncidentMode) {
    if (next === mode.value) return;
    closeAllOverlays();
    missionLogOpen.value = false;
    mode.value = next;
    const keep = next === 'normal' && TABS_BY_MODE.normal.some(t => t.id === tab.value);
    if (!keep) tab.value = TABS_BY_MODE[next][0].id;
  }
  /** Пришёл другой выезд, режим не менялся: как при начале выезда — сразу карточка. */
  function openNewIncident() {
    if (mode.value !== 'incident') return;
    closeAllOverlays();
    missionLogOpen.value = false;
    tab.value = TABS_BY_MODE.incident[0].id;
  }

  /** Вход выполнен (stores/session.ts): режим — от бэкенда. */
  function startSession(initialMode: IncidentMode) {
    isLoggedIn.value = true;
    sessionKey.value++;
    missionLogOpen.value = false;
    mode.value = initialMode;
    tab.value = TABS_BY_MODE[initialMode][0].id;
    navigate('registry');
  }
  function endSession() {
    isLoggedIn.value = false;
    closeAllOverlays();
    missionLogOpen.value = false;
    mode.value = 'incident';
    tab.value = TABS_BY_MODE.incident[0].id;
    navigate('start', true);
  }
  /**
   * Системная «Назад» / Esc: закрывает верхний слой.
   * На рабочем экране без открытых слоёв ничего не делает и возвращает false — тогда нативная
   * оболочка WebView решает сама, обычно сворачивает приложение (см. services/hostBridge.ts). Выход — только через меню пользователя:
   * случайное нажатие на выезде не должно сбрасывать сессию.
   */
  function back(): boolean {
    return closeTopOverlay();
  }

  return {
    screen, isLoggedIn, mode, tab, tabs, missionLogOpen, sessionKey, overlays,
    pushOverlay, removeOverlay, closeAllOverlays, syncFromHash, navigate,
    selectTab, openMissionLog, setMode, openNewIncident, startSession, endSession, back, screens: SCREENS,
  };
});
