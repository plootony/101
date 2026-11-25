import { computed, onBeforeUnmount, ref, toValue, type MaybeRefOrGetter } from 'vue';
import { DASH } from '../utils/format';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Таймер «чч:мм:сс» от заданного момента (мс). Момент приходит снаружи (с сервера),
 * поэтому пересоздание компонента — например, при смене вкладки — отсчёт не сбрасывает.
 * Неизвестный или битый момент (NaN) — «–», а не «NaN:NaN:NaN».
 */
export function useElapsed(startedAt: MaybeRefOrGetter<number>) {
  const now = ref(Date.now());
  const timer = window.setInterval(() => { now.value = Date.now(); }, 1000);
  onBeforeUnmount(() => clearInterval(timer));
  return computed(() => {
    const start = toValue(startedAt);
    if (!Number.isFinite(start)) return DASH;
    const s = Math.max(0, Math.floor((now.value - start) / 1000));
    return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`;
  });
}
