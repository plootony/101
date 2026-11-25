import { onBeforeUnmount, watch, type Ref } from 'vue';
import { useAppStore } from '../stores/app';

/**
 * Регистрирует открытый слой в стеке: системная «Назад» и Esc закроют его первым.
 * `close` должна перевести `isOpen` в false.
 * `backOnly` — вложенное состояние, которое закрывается только кнопкой «Назад», а при смене
 * вкладки сохраняется (например, выбранный гидрант внутри карты: закрывается сама карта).
 */
export function useOverlay(isOpen: Ref<boolean>, close: () => void, { backOnly = false } = {}) {
  const app = useAppStore();
  let id: number | null = null;
  watch(isOpen, open => {
    if (open && id === null) id = app.pushOverlay(() => { id = null; close(); }, backOnly);
    else if (!open && id !== null) { app.removeOverlay(id); id = null; }
  }, { immediate: true });
  onBeforeUnmount(() => { if (id !== null) app.removeOverlay(id); });
}
