<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { useSessionStore } from '../../stores/session';
import { useOverlay } from '../../composables/useOverlay';
import { useClickOutside } from '../../composables/useClickOutside';

/** compact — штатный режим: шапка тесная, имя мельче и ближе к кнопке. */
defineProps<{ compact?: boolean }>();

const session = useSessionStore();
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const menu = ref<HTMLElement | null>(null);

function close() { open.value = false; }
function toggle() {
  open.value = !open.value;
  if (open.value) nextTick(() => menu.value?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true }));
}
useOverlay(open, close);
useClickOutside(root, () => open.value, close);

function onMenuKey(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const items = [...(menu.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  const i = items.indexOf(document.activeElement as HTMLElement);
  items[(i + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
}

function run(action: () => void) { close(); action(); }

/**
 * Полная перезагрузка страницы — запасной выход, если интерфейс перестал отвечать. Сессия сохраняется:
 * после загрузки она восстанавливается как при запуске (session.bootstrap), открывается первая вкладка режима.
 */
function reload() { location.reload(); }

</script>

<template>
  <div ref="root" class="account-menu" :class="{ 'account-menu--compact': compact }">
    <button class="account-menu__name" type="button" aria-haspopup="menu" aria-controls="account-popover" :aria-expanded="open" @click="toggle">{{ session.user?.shortName }}</button>
    <button class="account-menu__settings" type="button" aria-haspopup="menu" aria-controls="account-popover" :aria-expanded="open" aria-label="Настройки и профиль" @click="toggle">
      <svg class="account-menu__settings-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M10.2 2.7h3.6l.55 2.36a7.3 7.3 0 0 1 1.74.72l2.06-1.28 2.54 2.54-1.28 2.06c.32.55.56 1.13.72 1.74l2.36.55v3.6l-2.36.55a7.3 7.3 0 0 1-.72 1.74l1.28 2.06-2.54 2.54-2.06-1.28c-.55.32-1.13.56-1.74.72l-.55 2.36h-3.6l-.55-2.36a7.3 7.3 0 0 1-1.74-.72L5.87 22l-2.54-2.54 1.28-2.06a7.3 7.3 0 0 1-.72-1.74l-2.36-.55v-3.6l2.36-.55c.16-.61.4-1.19.72-1.74L3.33 7.16l2.54-2.54 2.06 1.28c.55-.32 1.13-.56 1.74-.72z" transform="translate(0 -1) scale(.97)" /><circle cx="12" cy="12" r="3.1" /></svg>
    </button>
    <div v-show="open" id="account-popover" ref="menu" class="account-menu__popover" role="menu" aria-label="Меню пользователя" @keydown="onMenuKey">
      <button class="account-menu__item" role="menuitem" type="button" @click="run(reload)">Перезагрузить приложение</button>
      <button class="account-menu__item account-menu__item--danger" role="menuitem" type="button" @click="run(session.logout)">Выйти</button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.account-menu {
  position: relative;
  z-index: 15;
  display: flex;
  align-items: center;
  gap: 23px;

  // Вертикальный разделитель перед именем.
  &::before {
    content: '';
    width: 1px;
    height: 31px;
    background: var(--slate-77);
  }

  &--compact { gap: 14px; }

  &__name {
    padding: 7px 0;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 23px;
    font-weight: 700;
    letter-spacing: -.5px;
    white-space: nowrap;

    @include pressed { color: var(--orange-hover); }
  }

  &--compact &__name { font-size: 21px; }

  &__settings {
    display: grid;
    flex: 0 0 52px;
    place-items: center;
    width: 52px;
    height: 52px;
    padding: 0;
    border: 1px solid var(--stage);
    border-radius: 15px;
    background: rgb(var(--white-rgb) / .95);
    box-shadow: 0 5px 12px rgb(var(--slate-25-rgb) / .11);

    @include pressed { background: var(--orange-97); }
  }

  &__settings-icon {
    width: 26px;
    height: 26px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.1;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &__popover {
    position: absolute;
    top: 66px;
    right: 0;
    z-index: 20;
    width: 220px;
    padding: 7px;
    border: 1px solid var(--registry-divider);
    border-radius: 15px;
    background: var(--white);
    box-shadow: 0 14px 35px rgb(var(--slate-20-rgb) / .14);
  }

  &__item {
    display: block;
    width: 100%;
    padding: 11px 12px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    font-size: 14px;
    text-align: left;

    @include pressed { background: var(--orange-96); }
    &:focus-visible { background: var(--orange-96); }
  }

  &__item--danger { color: var(--orange-46); }
}
</style>
