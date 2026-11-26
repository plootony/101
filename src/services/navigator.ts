import type { LatLng } from '../types';
import { askNative } from './nativeShell';

/**
 * Маршрут строит не приложение, а навигатор на планшете; какой — выбирает пользователь.
 * Приложение отдаёт только точку назначения: `/_native/route?lat=…&lon=…` перехватывает оболочка
 * и предлагает выбор навигатора (docs/WEBVIEW.md, «Маршруты»). Начальная точка не передаётся —
 * навигатор ведёт от текущего местоположения устройства.
 * В браузере без оболочки — маршрут в Яндекс Картах в новой вкладке.
 */
export function openRoute([lat, lng]: LatLng): void {
  if (askNative('route', { lat: String(lat), lon: String(lng) })) return;
  window.open(`https://yandex.ru/maps/?rtext=~${lat},${lng}&rtt=auto`, '_blank', 'noopener');
}
