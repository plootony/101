<script setup lang="ts">
// Карточка боевого выезда (режим «Есть активный инцидент»).
import { computed, ref } from 'vue';
import type { ReactionPane, ReactionSub } from '../../config/reaction';
import { useActiveIncident, useIncidentEvents } from '../../queries/incident';
import { useOnline } from '../../composables/useOnline';
import { DASH, formatTime } from '../../utils/format';
import QueryState from '../common/QueryState.vue';
import ReactionBlock from './ReactionBlock.vue';
import ReactionDialog from './ReactionDialog.vue';
import MissionAlarmCard from './MissionAlarmCard.vue';
import MissionMiniMapCard from './MissionMiniMapCard.vue';
import EventList from './EventList.vue';
import MissionMapDialog from './MissionMapDialog.vue';
import EventsDialog from './EventsDialog.vue';

const { data: incident, error, refetch, isRefetchError, dataUpdatedAt, isFetching } = useActiveIncident();
const events = useIncidentEvents();
const online = useOnline();
// Карточка уже загружена, но обновить её не удаётся: на выезде важно видеть, что данные могли устареть.
const stale = computed(() => Boolean(incident.value) && (!online.value || isRefetchError.value));
const staleText = computed(() => {
  const at = dataUpdatedAt.value ? formatTime(new Date(dataUpdatedAt.value).toISOString()) : DASH;
  return `${online.value ? 'Сервер не отвечает' : 'Нет сети'} · данные от ${at}, могли устареть`;
});
// В tel: оставляем только цифры и «+»: пробелы и скобки из данных номеронабиратель не ждёт.
const applicantTel = computed(() => {
  const phone = incident.value?.applicantPhone;
  return phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null;
});

const eventsOpen = ref(false);
const mapCard = ref<InstanceType<typeof MissionMiniMapCard> | null>(null);
const mapOpenBtn = computed(() => mapCard.value?.returnFocus ?? null);
const eventsOpenBtn = ref<HTMLButtonElement | null>(null);

// Блок «Реагирование» и его развёрнутое окно показывают одни и те же вкладки.
const reactionPane = ref<ReactionPane>('reaction');
const reactionSub = ref<ReactionSub>('tech');
const reactionOpen = ref(false);
const reaction = ref<InstanceType<typeof ReactionBlock> | null>(null);
const reactionToggle = computed(() => reaction.value?.toggleBtn ?? null);
</script>

<template>
  <QueryState v-if="!incident" :loading="!error" :error="error" @retry="refetch()" />
  <section v-else class="mission-dashboard" aria-label="Карточка боевого выезда">
    <div v-if="stale" class="mission-dashboard__stale" role="alert">
      <span class="mission-dashboard__stale-text">{{ staleText }}</span>
      <button class="mission-dashboard__stale-retry" type="button" :disabled="isFetching" @click="refetch()">Обновить</button>
    </div>
    <div class="mission-dashboard__notice" role="status" aria-labelledby="home-title">
      <span aria-hidden="true" class="mission-dashboard__dot" />
      <h2 id="home-title" class="mission-dashboard__title" tabindex="-1">Есть активный инцидент</h2>
      <!-- tel:-ссылки открывает оболочка (номеронабиратель), см. docs/WEBVIEW.md, раздел «Звонки». -->
      <div v-if="applicantTel" class="mission-dashboard__contact" role="group" aria-label="Контактные действия">
        <span class="mission-dashboard__phone mission-dashboard__phone--number">{{ incident.applicantPhone }}</span>
        <a class="mission-dashboard__phone mission-dashboard__phone--call" :href="applicantTel"><svg aria-hidden="true" class="mission-dashboard__phone-icon" viewBox="0 0 24 24"><path d="M7 3.5 3.8 5.2c-1.6.8.9 7.9 5.6 12.3 4.5 4.3 10.5 5.2 11.3 3.6l1-3.7-4.4-2.1-2.5 2.4a15.1 15.1 0 0 1-7.2-7.1l2.1-2.4Z" /></svg><span>Позвонить заявителю</span></a>
      </div>
    </div>

    <div class="mission-dashboard__middle">
      <MissionAlarmCard :incident="incident" />
      <MissionMiniMapCard ref="mapCard" />
    </div>

    <div class="mission-dashboard__bottom">
      <section class="mission-dashboard__events" aria-label="Журнал пункта связи подразделения" aria-labelledby="home-feed-title">
        <div class="mission-dashboard__events-header">
          <h3 id="home-feed-title" class="mission-dashboard__events-title">Последние события</h3>
          <button ref="eventsOpenBtn" class="mission-dashboard__events-expand" type="button" aria-haspopup="dialog" aria-label="Развернуть журнал пункта связи подразделения" @click="eventsOpen = true">
            <svg aria-hidden="true" class="mission-dashboard__events-expand-icon" viewBox="0 0 24 24"><path d="M9 4H4v5m11 11h5v-5M4 4l6 6m10 10-6-6M15 4h5v5M20 4l-6 6" /></svg>
          </button>
        </div>
        <EventList v-if="events.data.value" class="mission-dashboard__events-list" :events="events.data.value.slice(0, 3)" variant="feed" />
        <QueryState v-else compact :loading="!events.error.value" :error="events.error.value" @retry="events.refetch()" />
      </section>
      <ReactionBlock
        ref="reaction"
        v-model:pane="reactionPane"
        v-model:sub="reactionSub"
        id-prefix="dashboard"
        variant="dashboard"
        @expand="reactionOpen = true"
      />
    </div>

    <MissionMapDialog :return-focus="mapOpenBtn" />
    <EventsDialog v-model:open="eventsOpen" :return-focus="eventsOpenBtn" />
    <ReactionDialog
      v-model:open="reactionOpen"
      v-model:pane="reactionPane"
      v-model:sub="reactionSub"
      id-prefix="dashboard-full"
      :return-focus="reactionToggle"
    />
  </section>
</template>

<style lang="scss" scoped>
.mission-dashboard {
  display: grid;
  grid-template-rows: auto auto auto;
  align-content: start;
  gap: 14px;
  min-height: 100%;
  color: var(--ink);

  // ---- Нет связи: данные карточки могли устареть ----
  &__stale {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 6px 6px 16px;
    border: 1px solid var(--red-89);
    border-radius: 14px;
    background: var(--red-94);
    color: var(--red-32);
    font-size: 16px;
    font-weight: 700;
  }

  &__stale-retry {
    min-height: 44px;
    margin-left: auto;
    padding: 0 20px;
    border: 1px solid var(--slate-90);
    border-radius: 12px;
    background: var(--white);
    color: var(--slate-20);
    font-size: 15px;
    font-weight: 600;

    @include pressed { background: var(--orange-96); }

    &:focus-visible { @include focus-ring; }
    &:disabled { opacity: .6; }
  }

  // ---- Баннер режима ----
  &__notice {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 69px;
    padding: 7px 10px 7px 15px;
    border: 1px solid var(--red-89);
    border-left: 5px solid var(--red-53);
    border-radius: 14px;
    background: linear-gradient(100deg, var(--red-94), var(--red-96) 70%, var(--red-94));
    box-shadow: 0 2px 9px rgb(var(--slate-25-rgb) / .07);
  }

  &__dot {
    position: relative;
    flex: 0 0 23px;
    width: 23px;
    height: 23px;
    margin-left: 5px;
    border-radius: 50%;
    background: var(--red);
    box-shadow: 0 0 0 5px var(--red-96), 0 0 0 7px var(--red-57);

    &::after {
      content: '';
      position: absolute;
      inset: -10px;
      border: 2px solid var(--red);
      border-radius: 50%;
      opacity: 0;
      animation: pulse 1.6s ease-out infinite;
    }
  }

  &__title {
    color: var(--red-37);
    font-size: 26px;
    font-weight: 800;
    letter-spacing: -.7px;
    line-height: 1.15;
    white-space: nowrap;

    // Фокус переводится на заголовок программно при открытии раздела — рамка не нужна.
    &:focus-visible { outline: none; }
  }

  &__contact {
    display: flex;
    align-items: center;
    gap: 9px;
    margin-left: auto;
  }

  &__phone {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 11px;
    height: 40px;
    border: 1px solid var(--slate-90);
    border-radius: 11px;
    font-size: 17px;
    font-weight: 800;
    text-decoration: none;
    white-space: nowrap;
    // Номер — только текст; звонит кнопка «Позвонить заявителю».
    &--number {
      min-width: 224px;
      background: linear-gradient(125deg, var(--white), var(--cold));
      box-shadow: 0 3px 9px rgb(var(--slate-34-rgb) / .13);
      color: var(--ink);
    }

    // Белый текст 17 px — только на --orange-action (контраст ≥ 4,5:1), см. STYLE-GUIDE.
    &--call {
      min-width: 316px;
      padding: 0 17px;
      border-color: var(--orange-action);
      background: linear-gradient(110deg, var(--orange-action), var(--orange-action-hover));
      box-shadow: 0 3px 8px rgb(var(--orange-rgb) / .17);
      color: var(--white);
      transition: filter .18s, transform .18s;

      @include touch-target;

      @include pressed {
        filter: brightness(.95);
        transform: scale(.98);
      }

      &:focus-visible { @include focus-ring(3px, 3px); }
    }
  }

  &__phone-icon {
    flex: 0 0 19px;
    width: 19px;
    height: 19px;
    fill: currentColor;
    stroke: currentColor;
  }

  // ---- Карточки тревоги и мини-карты ----
  &__middle {
    display: grid;
    grid-template-columns: minmax(0, 58fr) minmax(0, 42fr);
    align-items: stretch;
    gap: 9px;
    min-height: 0;
  }

  // ---- Последние события ----
  &__bottom {
    display: grid;
    grid-template-columns: minmax(0, 35fr) minmax(0, 65fr);
    gap: 9px;
    min-height: 230px;
  }

  // Блок тянется по высоте соседнего «Реагирования»: события делят высоту поровну,
  // чтобы под последним не оставалось пустоты; отступ снизу — как по бокам.
  &__events {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    padding: 0 12px 12px;
    border: 1px solid var(--objects-border);
    border-radius: 16px;
    background: linear-gradient(140deg, var(--white), var(--mist));
    box-shadow: 0 4px 12px rgb(var(--slate-31-rgb) / .11);
  }

  &__events-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    // Шапка вмещает кнопку «на весь экран» с одинаковыми отступами сверху, снизу и справа
    // (как строка вкладок «Реагирования»); заголовок — по центру кнопки.
    min-height: $expand-corner-space;
    margin-bottom: 4px;
    padding: 0 $expand-corner-space - 12px 0 0;
    border-bottom: 1px solid var(--slate-90);
  }

  &__events-title {
    margin: 0;
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -.4px;
    line-height: 1.1;
  }

  // Корень EventList: занимает оставшуюся высоту блока.
  &__events-list { flex: 1 1 auto; }

  &__events-expand {
    @include expand-button;
    @include expand-button-light;
    @include expand-button-corner;
  }

  &__events-expand-icon { @include expand-button-icon; }
}

@keyframes pulse {
  0% { transform: scale(.6); opacity: .85; }
  100% { transform: scale(1.5); opacity: 0; }
}
</style>
