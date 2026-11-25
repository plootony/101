<script setup lang="ts">
// Строка «название ……… значение» с пунктиром между ними.
// variant: default — вкладка «Характеристики»; wide — карточки полноэкранной карточки объекта
// (значению отведено больше места, шрифт чуть крупнее и жирнее).
withDefaults(defineProps<{ label: string; value: string; variant?: 'default' | 'wide' }>(), { variant: 'default' });
</script>

<template>
  <div class="info-row" :class="{ 'info-row--wide': variant === 'wide' }"><span class="info-row__key">{{ label }}</span><span class="info-row__dots" /><span class="info-row__value">{{ value }}</span></div>
</template>

<style lang="scss" scoped>
.info-row {
  display: flex;
  align-items: baseline;
  gap: 5px;
  min-height: 24px;
  font-size: 11.5px;
  line-height: 1.25;

  &__key {
    max-width: 80%;
    color: var(--slate-43);
  }

  &__dots {
    flex: 1;
    min-width: 7px;
    border-bottom: 1px dotted var(--line);
    transform: translateY(-2px);
  }

  &__value {
    max-width: 29%;
    color: var(--ink);
    font-weight: 600;
    text-align: right;
  }

  &--wide {
    min-height: 26px;
    font-size: 11.7px;
  }

  &--wide &__key { color: var(--slate-34); }

  &--wide &__value {
    max-width: 49%;
    color: var(--ink);
    font-size: 12px;
    font-weight: 700;
  }
}
</style>
