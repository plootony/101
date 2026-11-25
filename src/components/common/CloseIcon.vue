<script setup lang="ts">
// Значок «закрыть» для кнопок окон и панелей. SVG, а не символ «×»: у символа своя метрика шрифта
// (он стоит на базовой линии), поэтому в кнопке он смещён от центра. Размер — от font-size кнопки.
</script>

<template>
  <svg class="close-icon" aria-hidden="true" viewBox="0 0 12 12"><path d="M1 1l10 10m0-10L1 11" /></svg>
</template>

<style lang="scss" scoped>
.close-icon {
  display: block;
  width: .52em;
  height: .52em;
  margin: auto;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
}
</style>
