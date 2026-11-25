import { nextTick } from 'vue';

/**
 * Клавиатурная навигация по ARIA-вкладкам (←/→/Home/End), как в прототипе.
 * Возвращает обработчик keydown для кнопки вкладки.
 */
export function useTablist<T extends string>(ids: () => readonly T[], select: (id: T) => void) {
  return (event: KeyboardEvent, current: T) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const list = ids();
    const i = list.indexOf(current);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? list.length - 1
      : (i + (event.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
    select(list[next]);
    const tablist = (event.currentTarget as HTMLElement).closest('[role="tablist"]');
    nextTick(() => (tablist?.querySelectorAll<HTMLElement>('[role="tab"]')[next])?.focus({ preventScroll: true }));
  };
}
