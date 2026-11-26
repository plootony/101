<script setup lang="ts">
/**
 * Заставка при запуске. Страницы входа нет: входит оболочка APK (cookie сайта), а здесь видно,
 * что проверяется сессия, что нет связи (с повтором) или что сессии нет — тогда оболочка уже
 * показывает свой вход (stores/session.ts).
 */
import { computed } from 'vue';
import { useSessionStore } from '../../stores/session';
import AppScreen from '../layout/AppScreen.vue';
import QueryState from '../common/QueryState.vue';

const session = useSessionStore();

const SIGNED_OUT = {
  none: { title: 'Нет доступа', hint: 'Войдите в приложение под своей учётной записью.' },
  expired: { title: 'Сессия завершена', hint: 'Войдите в приложение заново.' },
  logout: { title: 'Вы вышли из системы', hint: 'Чтобы продолжить, войдите в приложение заново.' },
};
const signedOut = computed(() => (session.status === 'anonymous' ? SIGNED_OUT[session.reason] : null));
</script>

<template>
  <AppScreen id="start" class="start-screen" aria-labelledby="start-title">
    <h1 id="start-title" class="u-visually-hidden">Система-101 Московской области</h1>
    <div class="start-screen__brand" aria-hidden="true">
      <svg class="start-screen__shield"><use href="#shield" /></svg>
      <div class="start-screen__brand-copy">
        <div class="start-screen__brand-name">Система-<span class="start-screen__brand-accent">101</span></div>
        <div class="start-screen__region">Московской области</div>
      </div>
    </div>
    <div class="start-screen__status">
      <div v-if="signedOut" class="start-screen__signed-out" role="status">
        <p class="start-screen__title">{{ signedOut.title }}</p>
        <p class="start-screen__hint">{{ signedOut.hint }}</p>
      </div>
      <QueryState v-else :loading="session.status === 'checking'" :error="session.error" @retry="session.bootstrap()" />
    </div>
  </AppScreen>
</template>

<style lang="scss" scoped>
.start-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--s4);
  background:
    radial-gradient(ellipse at 104% 0%, var(--rust) 0%, transparent 19%),
    radial-gradient(ellipse at 96% 8%, var(--ember) 0%, transparent 31%),
    radial-gradient(ellipse at 100% 67%, var(--peach) 0%, transparent 30%),
    linear-gradient(115deg, var(--cold), var(--mist) 48%, var(--cold) 73%, var(--peach));

  &__brand {
    display: flex;
    align-items: center;
    gap: var(--s2);
  }

  &__shield {
    width: 112px;
    height: 122px;
  }

  &__brand-copy {
    padding-left: var(--s2);
    border-left: 3px solid var(--orange);
  }

  &__brand-name {
    font-size: 42px;
    font-weight: 800;
    letter-spacing: -1.6px;
    line-height: 1.08;
  }

  &__brand-accent { color: var(--brand); }

  &__region {
    margin-top: 3px;
    font-size: 23px;
  }

  // Место под состояние фиксированной высоты: смена «Загрузка…» → сообщение не сдвигает логотип.
  &__status {
    display: grid;
    place-items: center;
    width: 520px;
    min-height: 160px;
  }

  &__signed-out { text-align: center; }

  &__title {
    margin: 0;
    color: var(--ink);
    font-size: 22px;
    font-weight: 700;
  }

  &__hint {
    margin: var(--s1) 0 0;
    color: var(--muted);
    font-size: 17px;
    line-height: 1.4;
  }
}
</style>
