// Форматирование данных API для экрана. Время показываем по Москве, как в диспетчерской,
// независимо от часового пояса планшета.

const TIME_ZONE = 'Europe/Moscow';
const dateFmt = new Intl.DateTimeFormat('ru-RU', { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('ru-RU', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Нет значения. */
export const DASH = '–';

/**
 * Дата из API или null. Битая строка — тоже null: Intl.DateTimeFormat#format(Invalid Date) бросает
 * RangeError, и одна неверная дата с сервера уронила бы весь раздел.
 */
export function parseDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** «25.03.2026» */
export function formatDate(iso: string | null): string {
  const date = parseDate(iso);
  return date ? dateFmt.format(date) : DASH;
}
/** «12:34» */
export function formatTime(iso: string | null): string {
  const date = parseDate(iso);
  return date ? timeFmt.format(date) : DASH;
}
/** «25.03.2026 12:34» */
export function formatDateTime(iso: string | null): string {
  const date = parseDate(iso);
  return date ? `${dateFmt.format(date)} ${timeFmt.format(date)}` : DASH;
}
/** Значение или «–». */
export function orDash(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? DASH : String(value);
}
/** «Да» / «Нет» / «–». */
export function yesNo(value: boolean | null | undefined): string {
  return value === null || value === undefined ? DASH : value ? 'Да' : 'Нет';
}
/** Число по-русски: «4,4». */
export function formatNumber(value: number | null | undefined, maximumFractionDigits = 1): string {
  return value === null || value === undefined ? DASH : value.toLocaleString('ru-RU', { maximumFractionDigits });
}
