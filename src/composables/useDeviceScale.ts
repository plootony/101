import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

/** Логическая ширина макета; высота подстраивается под пропорции экрана (1340×800 → ~764). */
export const LOGICAL_WIDTH = 1280;
const MIN_HEIGHT = 720;
const MAX_HEIGHT = 820;

/**
 * Экранная клавиатура. Если оболочка уменьшает WebView под клавиатуру (adjustResize), высота окна
 * падает примерно вдвое — пересчёт масштаба сжал бы весь интерфейс. Такое уменьшение (та же ширина,
 * высота меньше на четверть и больше, фокус в поле ввода) считаем клавиатурой: масштаб не трогаем,
 * а холст сдвигаем вверх так, чтобы поле ввода осталось над клавиатурой (как adjustPan).
 */
const KEYBOARD_SHRINK = 0.75;
/** Зазор между полем ввода и клавиатурой, px экрана. */
const KEYBOARD_GAP = 16;

function isEditable(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable || el instanceof HTMLTextAreaElement) return true;
  return el instanceof HTMLInputElement && !['button', 'checkbox', 'radio', 'range', 'submit', 'reset'].includes(el.type);
}

export function useDeviceScale(canvas: Ref<HTMLElement | null>) {
  const width = ref(LOGICAL_WIDTH);
  const height = ref(MIN_HEIGHT);
  const scale = ref(1);
  /** Сдвиг холста вверх при открытой клавиатуре, px экрана; null — клавиатуры нет. */
  const keyboardOffset = ref<number | null>(null);
  /** Размер окна, под который посчитан масштаб (без клавиатуры). */
  let fitted = { w: 0, h: 0 };

  function offsetFor(field: HTMLElement, visibleHeight: number): number {
    const box = canvas.value?.getBoundingClientRect();
    if (!box) return 0;
    const bottom = field.getBoundingClientRect().bottom - box.top;
    return Math.max(0, Math.min(bottom + KEYBOARD_GAP - visibleHeight, box.height - visibleHeight));
  }

  function fit() {
    const w = document.body.clientWidth;
    const h = document.body.clientHeight;
    if (!w || !h) return;
    const field = document.activeElement;
    if (w === fitted.w && h < fitted.h * KEYBOARD_SHRINK && isEditable(field)) {
      keyboardOffset.value = offsetFor(field, h);
      return;
    }
    if (keyboardOffset.value !== null) {
      keyboardOffset.value = null;
      // WebView мог прокрутить body, показывая поле ввода; без сброса холст остался бы сдвинутым.
      document.body.scrollTop = 0;
    }
    fitted = { w, h };
    height.value = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.round(LOGICAL_WIDTH * h / w)));
    scale.value = Math.min(w / LOGICAL_WIDTH, h / height.value);
  }

  /** Фокус перешёл в другое поле при открытой клавиатуре — пересчитываем сдвиг. */
  function onFocusIn(event: FocusEvent) {
    const field = event.target as Element;
    if (keyboardOffset.value === null || !isEditable(field)) return;
    keyboardOffset.value = offsetFor(field, document.body.clientHeight);
  }

  let observer: ResizeObserver | null = null;
  onMounted(() => {
    observer = new ResizeObserver(fit);
    observer.observe(document.body);
    document.addEventListener('focusin', onFocusIn);
    fit();
  });
  onBeforeUnmount(() => {
    observer?.disconnect();
    document.removeEventListener('focusin', onFocusIn);
  });
  return { width, height, scale, keyboardOffset };
}
