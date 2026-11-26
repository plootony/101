<script setup lang="ts">
import { computed } from 'vue';
import { useSessionStore } from '../../stores/session';
import { useOnline } from '../../composables/useOnline';
import AppScreen from '../layout/AppScreen.vue';
import GosuslugiBadge from '../common/GosuslugiBadge.vue';

const session = useSessionStore();
const online = useOnline();
// Проверка сессии при запуске ждёт сети (запросы без связи на паузе): объясняем, почему кнопка неактивна.
const message = computed(() => session.error
  || (!online.value && (session.status === 'checking' || session.busy) ? 'Нет связи с сервером. Вход продолжится, когда сеть появится.' : ''));
/**
 * Изображение шлема: src/assets/helmet.(webp|png). Подключается при сборке, только если файл есть,
 * поэтому без него страница не делает лишний запрос (и не получает 404).
 */
const helmetSrc = Object.values(
  import.meta.glob<string>('../../assets/helmet.{webp,png}', { eager: true, query: '?url', import: 'default' }),
)[0];
</script>

<template>
  <AppScreen id="start" class="start-screen" aria-labelledby="welcome-title">
    <!-- Изображение шлема — src/assets/helmet.webp (из helmet.png прототипа). -->
    <img v-if="helmetSrc" class="start-screen__helmet" :src="helmetSrc" alt="Золотой пожарный шлем" fetchpriority="high" />
    <header class="start-screen__brand">
      <svg aria-hidden="true" class="start-screen__shield"><use href="#shield" /></svg>
      <div class="start-screen__brand-copy">
        <div class="start-screen__brand-name">Система-<span class="start-screen__brand-accent">101</span></div>
        <div class="start-screen__region">Московской области</div>
      </div>
    </header>
    <div class="start-screen__welcome">
      <h1 id="welcome-title" tabindex="-1">Добро пожаловать!</h1>
      <p class="start-screen__intro">Единая система приема и обработки сообщений о происшествиях<br /> в Московской области</p>
      <!-- Вход — через ЕСИА (stores/session.ts): пароль вводится только на стороне Госуслуг. -->
      <button
        class="start-screen__login"
        type="button"
        :disabled="session.busy || session.status === 'checking'"
        :aria-busy="session.busy || session.status === 'checking'"
        @click="session.login()"
      >
        <GosuslugiBadge />
        <span>{{ session.busy ? 'Вход…' : 'Войти через Госуслуги' }}</span>
        <span aria-hidden="true" class="start-screen__arrow">→</span>
      </button>
      <p class="start-screen__error" role="alert">{{ message }}</p>
    </div>
  </AppScreen>
</template>

<style lang="scss" scoped>
.start-screen {
  background:
    radial-gradient(ellipse at 104% 0%, var(--rust) 0%, transparent 19%),
    radial-gradient(ellipse at 96% 8%, var(--ember) 0%, transparent 31%),
    radial-gradient(ellipse at 100% 67%, var(--peach) 0%, transparent 30%),
    linear-gradient(115deg, var(--cold), var(--mist) 48%, var(--cold) 73%, var(--peach));

  &__helmet {
    position: absolute;
    right: var(--s4);
    bottom: var(--s3);
    width: 626px;
    height: 644px;
    object-fit: contain;
  }

  &__brand {
    position: absolute;
    top: var(--logo-top);
    left: calc(var(--gutter) - 9px);
    display: flex;
    align-items: center;
    gap: var(--s2);
    width: fit-content;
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

  &__welcome {
    position: absolute;
    top: var(--copy-top);
    left: var(--gutter);
  }

  &__intro {
    max-width: 440px;
    margin-top: var(--s3);
    color: var(--muted);
    font-size: 22px;
    line-height: 1.45;
  }

  &__login {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s1);
    width: 448px;
    height: 68px;
    margin-top: var(--s5);
    padding: 0 var(--s3);
    border: 0;
    border-radius: var(--pill);
    background: var(--orange-action);
    color: var(--white);
    font-size: 18px;
    font-weight: 600;
    transition: background .18s, transform .18s;

    &:not(:disabled) {
      @include pressed {
        background: var(--orange-action-hover);
        transform: scale(.98);
      }
    }

    // Проверка сессии при запуске и переход на Госуслуги.
    &:disabled { cursor: progress; }
  }

  &__error {
    width: 448px;
    min-height: 24px;
    margin-top: 12px;
    color: var(--red-40);
    font-size: 16px;
    line-height: 1.4;

    &:empty { visibility: hidden; }
  }

  &__arrow {
    font-size: 26px;
    font-weight: 400;
  }
}
</style>
