import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api, ApiError } from '../api';
import type { CurrentUser } from '../api/types';
import { queryClient, setUnauthorizedHandler } from '../queries/client';
import { queryKeys } from '../queries/keys';
import { sessionStateQuery } from '../queries/session';
import { askNative } from '../services/nativeShell';
import { useAppStore } from './app';

/**
 * checking — проверяем сессию; authenticated — рабочий экран; anonymous — сессии нет (входит оболочка);
 * failed — проверить не удалось (сеть, ошибка сервера), можно повторить.
 */
export type SessionStatus = 'checking' | 'anonymous' | 'authenticated' | 'failed';
/** Почему сессии нет: не было при запуске, истекла (401) или пользователь вышел. */
export type SignedOutReason = 'none' | 'expired' | 'logout';

/**
 * Сессия пользователя. Входит не страница, а оболочка APK: она логинится на сайт и получает cookie,
 * страница ходит с ней за данными (api/http.ts). Здесь — проверка сессии при запуске (GET /me),
 * пользователь, выход. Нет сессии или вышли — просим оболочку переходом на /_native/login или
 * /_native/logout (services/nativeShell.ts, docs/WEBVIEW.md).
 * Режим работы (выезд / штатный) приходит от бэкенда — см. queries/session.ts.
 */
export const useSessionStore = defineStore('session', () => {
  const app = useAppStore();
  const status = ref<SessionStatus>('checking');
  const user = ref<CurrentUser | null>(null);
  const reason = ref<SignedOutReason>('none');
  /** Ошибка проверки сессии (status = failed) — для заставки с кнопкой «Повторить». */
  const error = ref<unknown>(null);

  /** Загрузить пользователя и режим и открыть рабочий экран. Без повторов: ошибку лучше показать сразу. */
  async function enter() {
    const [me, state] = await Promise.all([
      queryClient.fetchQuery({ queryKey: queryKeys.me, queryFn: ({ signal }) => api().session.me(signal), retry: false }),
      queryClient.fetchQuery({ ...sessionStateQuery, retry: false }),
    ]);
    user.value = me;
    status.value = 'authenticated';
    app.startSession(state.mode);
  }

  /** Сессии нет: убрать данные, показать заставку и попросить оболочку о входе (или выходе). */
  function signOut(why: SignedOutReason) {
    queryClient.clear();
    user.value = null;
    reason.value = why;
    status.value = 'anonymous';
    app.endSession();
    askNative(why === 'logout' ? 'logout' : 'login');
  }

  /** При запуске (и по «Повторить» на заставке): проверить сессию по cookie. */
  async function bootstrap() {
    status.value = 'checking';
    error.value = null;
    try {
      await enter();
    } catch (e) {
      if (e instanceof ApiError && e.isUnauthorized) { signOut('none'); return; }
      error.value = e;
      status.value = 'failed';
    }
  }

  /** «Выйти» в меню: выход делает оболочка (у неё cookie и вход). */
  function logout() {
    signOut('logout');
  }

  // Сессия истекла (401 на любом запросе).
  setUnauthorizedHandler(() => {
    if (status.value === 'authenticated') signOut('expired');
  });

  return { status, user, reason, error, bootstrap, logout };
});
