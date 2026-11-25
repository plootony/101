import type { LatLng } from '../types';

/**
 * Маршрут строит 2ГИС, а не приложение. Ссылка открывает 2ГИС с маршрутом на машине до точки;
 * начальная точка не передаётся — 2ГИС ведёт от текущего местоположения устройства.
 * Схему dgis:// перехватывает оболочка WebView и открывает приложение 2ГИС (docs/WEBVIEW.md).
 * Формат: https://help.2gis.com/question/developers-launching-2gis-navigation-using-deeplink
 */
function routeUrl([lat, lng]: LatLng): string {
  return `dgis://2gis.ru/routeSearch/rsType/car/to/${lng},${lat}`;
}

/** Открыть маршрут до точки в 2ГИС. */
export function openRoute(to: LatLng): void {
  window.location.href = routeUrl(to);
}
