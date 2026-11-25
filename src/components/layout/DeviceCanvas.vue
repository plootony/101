<script setup lang="ts">
// Холст макета 1280×(720…820), масштабируемый под экран планшета.
import { computed, ref } from 'vue';
import { useDeviceScale } from '../../composables/useDeviceScale';

const root = ref<HTMLElement | null>(null);
const { width, height, scale, keyboardOffset } = useDeviceScale(root);
// При открытой клавиатуре холст прижат к верху окна и сдвинут так, чтобы поле ввода было видно.
const style = computed(() => ({
  width: `${width.value * scale.value}px`,
  height: `${height.value * scale.value}px`,
  ...(keyboardOffset.value === null ? {} : { alignSelf: 'start', translate: `0 ${-keyboardOffset.value}px` }),
}));
</script>

<template>
  <div ref="root" class="device-canvas" :style="style">
    <div class="device-canvas__frame" :style="{ width: `${width}px`, height: `${height}px`, transform: `scale(${scale})` }">
      <main class="device-canvas__main"><slot /></main>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.device-canvas {
  position: relative;

  // Портретная ориентация запрещена: поверх показывается RotateNotice.
  @media (orientation: portrait) { visibility: hidden; }

  &__frame {
    position: absolute;
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    overflow: hidden;
    background: var(--white);
    transform-origin: top left;
  }

  &__main {
    position: relative;
    overflow: clip;
    isolation: isolate;
  }
}
</style>
