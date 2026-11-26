/**
 * Действия, которые выполняет оболочка APK, а не страница: вход и выход (сессию APK получает сам —
 * cookie сайта), выбор навигатора для маршрута. Страница просит о них переходом на
 * `/_native/<действие>?…`; оболочка перехватывает его в `shouldOverrideUrlLoading` (docs/WEBVIEW.md).
 */
export type NativeAction = 'login' | 'logout' | 'route';

/**
 * Страница открыта в оболочке: в APK на Capacitor или из ресурсов APK (WebViewAssetLoader).
 * В обычном браузере перехватывать переход некому — `/_native/…` открыл бы 404 вместо приложения.
 */
export function inNativeShell(): boolean {
  const cap = (window as Window & { Capacitor?: { isNativePlatform?(): boolean } }).Capacitor;
  return cap?.isNativePlatform?.() === true || location.hostname === 'appassets.androidplatform.net';
}

/** Попросить оболочку выполнить действие. false — оболочки нет (обычный браузер), ничего не сделано. */
export function askNative(action: NativeAction, params?: Record<string, string>): boolean {
  if (!inNativeShell()) return false;
  const query = params ? `?${new URLSearchParams(params)}` : '';
  window.location.href = `/_native/${action}${query}`;
  return true;
}
