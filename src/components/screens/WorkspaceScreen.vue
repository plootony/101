<script setup lang="ts">
// Рабочее пространство: шапка с вкладками и содержимое выбранного раздела.
import { computed, watch } from 'vue';
import { useAppStore } from '../../stores/app';
import { useSessionState } from '../../queries/session';
import { useOverlay } from '../../composables/useOverlay';
import AppScreen from '../layout/AppScreen.vue';
import WorkspaceHeader from '../header/WorkspaceHeader.vue';
import MissionDashboard from '../mission/MissionDashboard.vue';
import MissionLog from '../mission/MissionLog.vue';
import TripsRegistry from '../trips/TripsRegistry.vue';
import RoadsJournal from '../roads/RoadsJournal.vue';
import ObjectsRegistry from '../objects/ObjectsRegistry.vue';
import WaterRegistry from '../water/WaterRegistry.vue';

const app = useAppStore();
const isWater = computed(() => app.tab === 'water');
const hasSession = computed(() => app.sessionKey > 0);
// Журнал выезда открыт поверх карточки: «Назад» возвращает на карточку.
const logOpen = computed(() => app.missionLogOpen);
useOverlay(logOpen, () => { app.missionLogOpen = false; });
/** Что показано в области: вкладка или журнал выезда (для модификаторов отступов). */
const view = computed(() => (logOpen.value ? 'missionlog' : app.tab));

// Режим (выезд / штатный) задаёт бэкенд; состояние опрашивается, смена режима переключает вкладки.
// Новый выезд при том же режиме (выезд A сменился выездом B между опросами) тоже открывает карточку.
const sessionState = useSessionState();
watch(
  () => [sessionState.data.value?.mode, sessionState.data.value?.incidentId] as const,
  ([mode, incidentId], [prevMode, prevIncidentId]) => {
    if (!mode) return;
    if (mode !== app.mode) app.setMode(mode);
    else if (mode === 'incident' && prevMode === 'incident' && incidentId && incidentId !== prevIncidentId) app.openNewIncident();
  },
);
</script>

<template>
  <AppScreen
    id="registry"
    class="workspace-screen"
    :aria-label="app.mode === 'normal' ? 'Реестры и журналы' : 'Боевой выезд, реестры и журналы'"
  >
    <WorkspaceHeader />

    <!--
      Разделы монтируются только после первого входа: экран рабочего пространства живёт в DOM
      с самого старта (ради анимации слайдов), но карты и таймеры не должны работать до входа.
      После выхода содержимое остаётся, чтобы не пропадать во время анимации ухода.
      key: при новом входе разделы начинают с чистого состояния.
    -->
    <div
      v-if="hasSession"
      v-show="!isWater"
      id="registry-scroll"
      :key="`scroll-${app.sessionKey}`"
      class="workspace-screen__scroll"
      :class="`workspace-screen__scroll--${view}`"
      aria-label="Область реестра"
      tabindex="0"
    >
      <div
        id="registry-panel"
        class="workspace-screen__panel"
        :class="`workspace-screen__panel--${view}`"
        role="tabpanel"
        :aria-labelledby="`tab-${app.tab}`"
      >
        <MissionDashboard v-if="app.tab === 'home' && !logOpen" />
        <TripsRegistry v-else-if="app.tab === 'trips'" />
        <RoadsJournal v-else-if="app.tab === 'roads'" />
        <ObjectsRegistry v-else-if="app.tab === 'objects'" />
      </div>
      <MissionLog v-if="app.tab === 'home' && logOpen" />
    </div>

    <WaterRegistry v-if="hasSession && isWater" :key="`water-${app.sessionKey}`" />
  </AppScreen>
</template>

<style lang="scss" scoped>
.workspace-screen {
  background:
    radial-gradient(ellipse at 45% 82%, rgb(var(--white-rgb) / .6) 0%, transparent 58%),
    linear-gradient(145deg, var(--stage), var(--stage) 64%, var(--registry-divider));
  color: var(--ink);

  // Область под шапкой; отступы и прокрутка зависят от раздела.
  &__scroll {
    position: absolute;
    inset: 118px 0 0;
    // Верхний отступ вынесен в переменную: по ней липкие шапки таблиц (TripsRegistry)
    // прилипают к краю области прокрутки, а не на отступ ниже.
    // Отступы реестров одинаковые (выезды, проезды, объекты): заголовок и таблица на одном месте.
    --workspace-scroll-pad-top: 11px;
    padding: var(--workspace-scroll-pad-top) 10px 20px;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    @include scrollbar-thin;
  }

  &__scroll--home {
    padding: 18px 8px 9px;
    @include scrollbar-thin(var(--slate-71));
  }

  &__scroll--missionlog { padding: 12px 16px 20px; }

  // Журнал проездов и реестр объектов прокручивают таблицу внутри себя.
  &__scroll--roads,
  &__scroll--objects {
    padding: var(--workspace-scroll-pad-top) 10px 10px;
    overflow: hidden;
  }

  // Карточка растягивается минимум на высоту области и прокручивается целиком.
  &__panel--home { min-height: 100%; }

  &__panel--missionlog { min-width: 0; }

  // Журнал проездов и реестр объектов прокручивают таблицу внутри себя.
  &__panel--roads,
  &__panel--objects {
    height: 100%;
    min-height: 0;
  }
}
</style>
