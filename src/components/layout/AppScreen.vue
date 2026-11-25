<script setup lang="ts">
// Экран приложения со слайд-переходом (текущий / пройденный / следующий), как в прототипе.
import { useScreen } from '../../composables/useScreen';
import type { Screen } from '../../types';

const props = defineProps<{ id: Screen }>();
const { current, past, inert } = useScreen(props.id);
</script>

<template>
  <section :id="id" class="app-screen" :class="{ 'app-screen--current': current, 'app-screen--past': past }" :inert="inert">
    <slot />
  </section>
</template>

<style lang="scss" scoped>
.app-screen {
  position: absolute;
  inset: 0;
  opacity: 0;
  visibility: hidden;
  transform: translateX(32px);
  transition:
    opacity var(--duration),
    transform var(--duration),
    visibility 0s linear var(--duration);

  &--past { transform: translateX(-32px); }

  &--current {
    z-index: 1;
    opacity: 1;
    visibility: visible;
    transform: none;
    transition-delay: 0s;
  }
}
</style>
