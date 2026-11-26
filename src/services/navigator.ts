import type { LatLng } from '../types';

/**
 * Маршрут строит не приложение, а навигатор на планшете; какой — выбирает пользователь.
 * Приложение отдаёт только точку назначения: переход на `/_native/route?lat=…&lon=…` перехватывает
 * оболочка WebView и предлагает выбор навигатора (docs/WEBVIEW.md, «Маршруты»). Начальная точка
 * не передаётся — навигатор ведёт от текущего местоположения устройства.
 */
function routeUrl([lat, lng]: LatLng): string {
  return `/_native/route?${new URLSearchParams({ lat: String(lat), lon: String(lng) })}`;
}

/**
 * Страница открыта в оболочке: в APK на Capacitor или из ресурсов APK (WebViewAssetLoader).
 * В обычном браузере перехватывать переход некому — /_native/route открыл бы 404 вместо приложения.
 */
function inNativeShell(): boolean {
  const cap = (window as Window & { Capacitor?: { isNativePlatform?(): boolean } }).Capacitor;
  return cap?.isNativePlatform?.() === true || location.hostname === 'appassets.androidplatform.net';
}

/** Открыть маршрут до точки: в оболочке — выбор навигатора, в браузере — Яндекс Карты в новой вкладке. */
export function openRoute(to: LatLng): void {
  if (inNativeShell()) {
    window.location.href = routeUrl(to);
    return;
  }
  const [lat, lng] = to;
  window.open(`https://yandex.ru/maps/?rtext=~${lat},${lng}&rtt=auto`, '_blank', 'noopener');
}
