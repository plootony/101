/**
 * Интерфейс для нативной оболочки (WebView), которую делает другая команда.
 * Контракт и пример подключения на стороне Android — docs/WEBVIEW.md.
 *
 * Веб-приложение не зависит от оболочки: в обычном браузере мост просто не используется.
 */

/** Версия контракта: меняется при несовместимых изменениях интерфейса. */
export const HOST_BRIDGE_VERSION = 1;

export interface System101Bridge {
  readonly version: number;
  /**
   * Системная кнопка «Назад».
   * true — веб-приложение обработало нажатие: закрыло верхний слой (окно, меню, панель) или вернулось
   * в прошлый раздел (вкладка, с журнала выезда — на карточку);
   * false — первый раздел без слоёв или стартовый экран: оболочка решает сама (обычно сворачивает приложение).
   */
  back(): boolean;
}

declare global {
  interface Window {
    System101?: System101Bridge;
  }
}

/** Публикует мост в window.System101 и сообщает оболочке событием `system101:ready`. */
export function exposeHostBridge(handlers: { back: () => boolean }) {
  const bridge: System101Bridge = Object.freeze({
    version: HOST_BRIDGE_VERSION,
    back: () => handlers.back(),
  });
  window.System101 = bridge;
  window.dispatchEvent(new CustomEvent('system101:ready', { detail: { version: HOST_BRIDGE_VERSION } }));
}
