<script setup lang="ts">
// Плашки под заголовком карточки объекта: ранг пожара, тип и состояние (с галочкой).
// variant: modal — карточка в модальном окне; full — полноэкранная карточка (чуть мельче и плотнее).
withDefaults(
  defineProps<{ rank: string; type: string; state: string; variant?: 'modal' | 'full' }>(),
  { variant: 'modal' },
);
</script>

<template>
  <div class="object-badges" :class="{ 'object-badges--full': variant === 'full' }" aria-label="Сведения об объекте">
    <span class="object-badges__badge object-badges__badge--rank">{{ rank }}</span>
    <span class="object-badges__badge object-badges__badge--type">{{ type }}</span>
    <span class="object-badges__badge object-badges__badge--state"><svg class="object-badges__icon" aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" /><path class="object-badges__icon-mark" d="m4.4 8 2.3 2.4 4.8-4.8" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" /></svg>{{ state }}</span>
  </div>
</template>

<style lang="scss" scoped>
.object-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 13px;

  &__badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 26px;
    padding: 4px 10px;
    border-radius: 5px;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;

    &--rank {
      background: var(--red-47);
      color: var(--white);
    }

    &--type {
      background: var(--mist);
      color: var(--slate-20);
    }

    &--state {
      background: var(--objects-green-bg);
      color: var(--objects-green);
    }
  }

  &__icon {
    width: 14px;
    height: 14px;
    fill: currentColor;
  }

  &__icon-mark { stroke: var(--white); }

  &--full { gap: 10px; }

  &--full &__badge {
    min-height: 25px;
    font-size: 12px;
  }
}
</style>
