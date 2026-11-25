<script setup lang="ts">
import { useAppStore } from '../../stores/app';
import { useTablist } from '../../composables/useTablist';
import type { TabId } from '../../types';
import AccountMenu from './AccountMenu.vue';

const app = useAppStore();
const onTabKey = useTablist<TabId>(() => app.tabs.map(t => t.id), id => app.selectTab(id));
</script>

<template>
  <!-- Выезд — карточка выезда и четыре реестра; штатный режим — четыре реестра и статус. -->
  <header class="workspace-header" :class="`workspace-header--mode-${app.mode}`">
    <div class="workspace-header__tabs" role="tablist" aria-label="Разделы системы">
      <button
        v-for="t in app.tabs"
        :id="`tab-${t.id}`"
        :key="t.id"
        class="workspace-header__tab"
        :class="`workspace-header__tab--${t.id}`"
        role="tab"
        type="button"
        :aria-selected="app.tab === t.id"
        :aria-controls="t.id === 'water' ? 'water-map-view' : 'registry-panel'"
        :tabindex="app.tab === t.id ? 0 : -1"
        @click="app.selectTab(t.id)"
        @keydown="onTabKey($event, t.id)"
      >
        {{ t.label[0] }}<br />{{ t.label[1] }}
        <template v-if="t.alert">
          <span aria-hidden="true" class="workspace-header__tab-alert" />
          <span class="u-visually-hidden"> — есть активный инцидент</span>
        </template>
      </button>
    </div>

    <!-- Компактный индикатор штатного режима внутри шапки, без анимации. -->
    <div v-if="app.mode === 'normal'" class="workspace-header__status" role="status" aria-label="Активных инцидентов нет">
      <span class="workspace-header__status-icon" aria-hidden="true">
        <svg class="workspace-header__status-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7" /></svg>
      </span>
      <span class="workspace-header__status-copy">
        <strong class="workspace-header__status-title">Активных инцидентов нет</strong>
        <span class="workspace-header__status-note">Штатный режим работы</span>
      </span>
    </div>

    <AccountMenu class="workspace-header__account" :compact="app.mode === 'normal'" />
  </header>
</template>

<style lang="scss" scoped>
// Ширины вкладок: по самой длинной строке подписи жирным 18 px (выбранная вкладка) + 6 px с каждой стороны,
// чтобы подпись всегда в две строки и вкладка не меняла ширину при выборе. Одинаковы в обоих режимах.
$tab-widths: (home: 157px, trips: 163px, water: 163px, roads: 218px, objects: 173px);

.workspace-header {
  position: relative;
  z-index: 11;
  display: flex;
  align-items: center;
  height: 118px;
  padding: 0 22px;
  border-radius: 0 0 24px 24px;
  background: rgb(var(--white-rgb) / .77);
  box-shadow: 0 11px 25px rgb(var(--slate-34-rgb) / .09);

  // Тёплый блик поверх фона шапки.
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: inherit;
    background: linear-gradient(151deg, transparent 58%, rgb(var(--orange-74-rgb) / .4) 68%, rgb(var(--peach-rgb) / .2) 76%, transparent 84%);
    filter: blur(15px);
    pointer-events: none;
  }

  &--mode-normal {
    gap: 11px;
    padding: 0 15px;
  }

  &__tabs {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 4px;
    overflow-x: auto;
  }

  &--mode-normal &__tabs {
    gap: 9px;
    min-width: 0;
  }

  &__tab {
    position: relative;
    display: grid;
    flex: 0 0 auto;
    place-items: center;
    height: 76px;
    padding: 7px 0;
    border: 0;
    border-radius: 20px;
    background: transparent;
    color: var(--slate-23);
    // Один кегль во всех режимах (раньше на выезде было 15 px, в штатном — 18 px).
    font-size: 18px;
    font-weight: 400;
    line-height: 1.24;
    text-align: center;
    white-space: nowrap;
    transition: background .18s;

    @each $id, $width in $tab-widths {
      &--#{$id} { width: $width; }
    }

    &:not([aria-selected='true']) {
      @include pressed { background: rgb(var(--slate-20-rgb) / .06); }
    }

    &[aria-selected='true'] {
      background: linear-gradient(110deg, var(--orange-96), var(--orange-92) 75%, var(--registry-peach));
      color: var(--ink);
      font-weight: 700;
    }

    // Оранжевая полоска под выбранной вкладкой: нижняя рамка слоя размером с вкладку и с тем же радиусом,
    // поэтому полоска повторяет скругление и сходит на нет в углах, а не торчит за них прямыми краями.
    // Свечение — drop-shadow: идёт по форме рамки (box-shadow светился бы по всему прямоугольнику).
    &[aria-selected='true']::after {
      content: '';
      position: absolute;
      inset: 0;
      border-bottom: 4px solid var(--orange);
      border-radius: inherit;
      filter: drop-shadow(0 2px 3px rgb(var(--orange-rgb) / .5));
      pointer-events: none;
    }
  }

  &__tab-alert {
    position: absolute;
    top: 11px;
    right: 11px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--red);

    // Расходящееся кольцо. Анимируются только transform и opacity — их ведёт видеокарта без перерисовки
    // страницы; анимация box-shadow перерисовывала шапку каждый кадр всё время выезда.
    // Кольцо поверх точки: красное на красном не заметно.
    &::before {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 50%;
      background: rgb(var(--red-rgb) / .56);
      animation: tab-alert-pulse 1.6s ease-out infinite;
    }
  }

  &__status {
    position: relative;
    z-index: 2;
    display: flex;
    flex: 0 0 240px;
    align-items: center;
    gap: 10px;
    width: 240px;
    min-width: 0;
    height: 68px;
    padding: 8px 11px;
    border: 1px solid var(--green-86);
    border-left: 4px solid var(--green-57);
    border-radius: 14px;
    background: linear-gradient(110deg, var(--green-96), var(--green-97));
    box-shadow: 0 3px 10px rgb(var(--green-44-rgb) / .09);
  }

  &__status-icon {
    display: grid;
    flex: 0 0 32px;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--green-86);
    border-radius: 50%;
    background: var(--green-93);
    color: var(--green-48);
  }

  &__status-check {
    width: 20px;
    height: 20px;
  }

  &__status-copy {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  &__status-title {
    display: block;
    color: var(--green-40);
    font-size: 15px;
    font-weight: 800;
    letter-spacing: -.3px;
    line-height: 1.13;
  }

  &__status-note {
    display: block;
    color: var(--green-46); // ≥ 4,5:1
    font-size: 11px;
    font-weight: 650;
    line-height: 1.2;
  }

  &__account {
    flex: 0 0 auto;
    margin-left: auto;
  }
}

// Кольцо от 10 до 28 px (было box-shadow 0 → 9px) с затуханием.
@keyframes tab-alert-pulse {
  0% { transform: scale(1); opacity: 1; }
  100% { transform: scale(2.8); opacity: 0; }
}
</style>
