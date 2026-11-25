import { onBeforeUnmount, onMounted, type Ref } from 'vue';

/** Закрывает выпадающий слой при касании вне его области (pointerdown, как в прототипе). */
export function useClickOutside(root: Ref<HTMLElement | null>, isOpen: () => boolean, close: () => void) {
  const handler = (event: PointerEvent) => {
    if (isOpen() && root.value && !root.value.contains(event.target as Node)) close();
  };
  onMounted(() => document.addEventListener('pointerdown', handler));
  onBeforeUnmount(() => document.removeEventListener('pointerdown', handler));
}
