<script setup lang="ts">
// Логотип «госуслуги» в виде плашки. Декоративный: рядом всегда есть текст «Госуслуги».
// variant: button — на оранжевой кнопке входа; card — на белой карточке (с рамкой и тенью).
withDefaults(defineProps<{ variant?: 'button' | 'card' }>(), { variant: 'button' });
</script>

<template>
  <span aria-hidden="true" class="gosuslugi-badge" :class="{ 'gosuslugi-badge--card': variant === 'card' }">гос<span class="gosuslugi-badge__accent">услуги</span></span>
</template>

<style lang="scss" scoped>
.gosuslugi-badge {
  display: inline-block;
  padding: 7px var(--s2);
  border-radius: var(--pill);
  background: var(--white);
  color: var(--blue);
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -.8px;

  &--card {
    border: 1px solid var(--cold);
    box-shadow: 0 2px 8px rgb(var(--blue-32-rgb) / .08);
  }

  &__accent { color: var(--red); }
}
</style>
