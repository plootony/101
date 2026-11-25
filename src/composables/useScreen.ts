import { computed } from 'vue';
import { useAppStore } from '../stores/app';
import type { Screen } from '../types';

/** Классы слайд-перехода экранов (current / past), как в прототипе. */
export function useScreen(id: Screen) {
  const app = useAppStore();
  const current = computed(() => app.screen === id);
  const past = computed(() => app.screens.indexOf(id) < app.screens.indexOf(app.screen));
  return { current, past, inert: computed(() => (current.value ? undefined : true)) };
}
