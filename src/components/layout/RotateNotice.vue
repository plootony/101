<template>
  <div class="rotate-notice" role="alert">
    <svg class="rotate-notice__icon" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="9" y="4" width="18" height="30" rx="3" />
      <rect x="14" y="26" width="30" height="18" rx="3" />
      <path d="M33 8a11 11 0 0 1 8 9m0 0 2-4m-2 4-4-2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span class="rotate-notice__title">Поверните планшет горизонтально</span>
    <small class="rotate-notice__hint">Приложение работает только в альбомной ориентации</small>
  </div>
</template>

<style lang="scss" scoped>
// Портретная ориентация запрещена: таблицы нечитаемы.
.rotate-notice {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: none;
  place-content: center;
  gap: 18px;
  padding: 24px;
  background: var(--stage);
  color: var(--ink);
  font-size: 22px;
  font-weight: 700;
  text-align: center;

  @media (orientation: portrait) { display: grid; }

  &__icon {
    justify-self: center;
    width: 96px;
    height: 96px;
    fill: none;
    stroke: var(--orange);
    stroke-width: 1.6;
  }

  &__hint {
    color: var(--muted);
    font-size: 15px;
    font-weight: 500;
  }
}
</style>
