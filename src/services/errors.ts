// Глобальная обработка ошибок. Ошибки пишутся в консоль: в WebView её видно через chrome://inspect
// и в logcat оболочки (WebChromeClient.onConsoleMessage, docs/WEBVIEW.md). Отправку отчётов на сервер
// подключать здесь же, в reportError, когда появится эндпоинт.
import type { App } from 'vue';

const CHUNK_RELOAD_KEY = 'system101.chunkReload';

/** Единая точка учёта ошибок. */
export function reportError(error: unknown, context: string): void {
  console.error(`[Система-101] ${context}`, error);
}

/** Ошибки рендера, обработчиков и хуков Vue: раздел мог сломаться, но приложение продолжает работать. */
export function installAppErrorHandler(app: App): void {
  app.config.errorHandler = (error, _instance, info) => reportError(error, `Vue: ${info}`);
}

/** Ошибки вне Vue: необработанные исключения и отклонённые промисы, сбой загрузки чанка. */
export function installWindowErrorHandlers(): void {
  window.addEventListener('error', event => reportError(event.error ?? event.message, 'window.onerror'));
  window.addEventListener('unhandledrejection', event => reportError(event.reason, 'unhandledrejection'));
  // Чанк (карта, демо-панель) не загрузился — один раз перезагружаем страницу, дальше только сообщаем.
  window.addEventListener('vite:preloadError', event => {
    reportError(event.payload, 'vite:preloadError');
    try {
      if (sessionStorage.getItem(CHUNK_RELOAD_KEY)) return;
      sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
    } catch {
      return;
    }
    event.preventDefault();
    location.reload();
  });
}

/** Приложение не запустилось (например, не загрузился источник данных): вместо белого экрана — сообщение. */
export function showFatalError(root: HTMLElement, error: unknown): void {
  reportError(error, 'Запуск приложения');
  const box = document.createElement('div');
  box.className = 'fatal-error';
  box.setAttribute('role', 'alert');
  const title = document.createElement('p');
  title.className = 'fatal-error__title';
  title.textContent = 'Не удалось запустить приложение';
  const text = document.createElement('p');
  text.className = 'fatal-error__text';
  text.textContent = 'Проверьте связь и перезапустите. Если ошибка повторяется — сообщите в техподдержку.';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'fatal-error__button';
  button.textContent = 'Перезапустить';
  button.addEventListener('click', () => location.reload());
  box.append(title, text, button);
  root.replaceChildren(box);
}
