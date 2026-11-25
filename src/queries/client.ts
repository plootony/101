import { onlineManager, QueryCache, QueryClient } from '@tanstack/vue-query';
import { ApiError } from '../api';

/** Повторять ли запрос: ошибки клиента (4xx) повторять бессмысленно, сеть и 5xx — до двух раз. */
function shouldRetry(failureCount: number, error: unknown) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failureCount < 2;
}

let onUnauthorized: () => void = () => {};
/** Что делать, если сервер ответил 401 (сессия истекла): задаёт stores/session.ts. */
export function setUnauthorizedHandler(handler: () => void) { onUnauthorized = handler; }

// Vue Query 5 при запуске считает, что сеть есть, и узнаёт об обрыве только по событию offline.
// Приложение могли открыть уже без связи — берём начальное значение у браузера.
onlineManager.setOnline(navigator.onLine);

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: error => { if (error instanceof ApiError && error.isUnauthorized) onUnauthorized(); },
  }),
  defaultOptions: {
    queries: {
      retry: shouldRetry,
      // Планшет всегда онлайн, но связь на выезде бывает нестабильной: данные считаем свежими 30 с,
      // при возврате связи обновляем.
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});
