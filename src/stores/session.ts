import { defineStore } from 'pinia';
import { ref } from 'vue';
import { onlineManager } from '@tanstack/vue-query';
import { api, ApiError } from '../api';
import type { CurrentUser } from '../api/types';
import { queryClient, setUnauthorizedHandler } from '../queries/client';
import { queryKeys } from '../queries/keys';
import { sessionStateQuery } from '../queries/session';
import { useAppStore } from './app';

export type SessionStatus = 'checking' | 'anonymous' | 'authenticated';

/** Адрес возврата после входа через ЕСИА: бэкенд добавит к нему ?code=… */
const returnTo = () => `${location.origin}${location.pathname}`;

/**
 * Сессия пользователя: вход через ЕСИА (через бэкенд), текущий пользователь, выход.
 * Режим работы (выезд / штатный) приходит от бэкенда — см. queries/session.ts.
 */
export const useSessionStore = defineStore('session', () => {
  const app = useAppStore();
  const status = ref<SessionStatus>('checking');
  const user = ref<CurrentUser | null>(null);
  const busy = ref(false);
  /** Текст ошибки входа для стартового экрана. */
  const error = ref('');

  /**
   * Загрузить пользователя и режим и открыть рабочий экран.
   * Без повторов: при запуске и входе пользователь ждёт на стартовом экране, ошибку лучше показать сразу.
   */
  async function enter() {
    const [me, state] = await Promise.all([
      queryClient.fetchQuery({ queryKey: queryKeys.me, queryFn: ({ signal }) => api().session.me(signal), retry: false }),
      queryClient.fetchQuery({ ...sessionStateQuery, retry: false }),
    ]);
    user.value = me;
    status.value = 'authenticated';
    app.startSession(state.mode);
  }

  function fail(e: unknown) {
    status.value = 'anonymous';
    if (!(e instanceof ApiError && e.isUnauthorized)) error.value = e instanceof Error ? e.message : 'Не удалось войти';
  }

  /** При запуске: завершить вход (если вернулись из ЕСИА с кодом) или восстановить сессию. */
  async function bootstrap() {
    const code = new URLSearchParams(location.search).get('code');
    try {
      if (code) {
        history.replaceState(history.state, '', `${location.pathname}${location.hash}`);
        await api().auth.complete(code);
      }
      await enter();
    } catch (e) {
      fail(e);
    }
  }

  async function login() {
    if (busy.value) return;
    // Без сети вход не начинаем: в WebView переход на ЕСИА без связи заменил бы приложение страницей ошибки.
    if (!onlineManager.isOnline()) { error.value = 'Нет связи с сервером. Проверьте подключение.'; return; }
    busy.value = true;
    error.value = '';
    try {
      await api().auth.start(returnTo());
      await enter();
    } catch (e) {
      fail(e);
    } finally {
      busy.value = false;
    }
  }

  async function logout() {
    try { await api().auth.logout(); } catch { /* сессию на устройстве завершаем в любом случае */ }
    queryClient.clear();
    user.value = null;
    status.value = 'anonymous';
    app.endSession();
  }

  // Сессия истекла (401 на любом запросе): на стартовый экран с понятным сообщением.
  setUnauthorizedHandler(() => {
    if (status.value !== 'authenticated') return;
    queryClient.clear();
    user.value = null;
    status.value = 'anonymous';
    error.value = 'Сессия завершена. Войдите снова.';
    app.endSession();
  });

  return { status, user, busy, error, bootstrap, login, logout };
});
