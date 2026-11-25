<script setup lang="ts">
// Журнал боевого выезда: сведения, адрес, блок «Реагирование», показатели и журнал пункта связи.
import { computed, ref } from 'vue';
import type { ReactionPane, ReactionSub } from '../../config/reaction';
import { useActiveIncident, useIncidentDispatchLog } from '../../queries/incident';
import { formatDateTime, orDash } from '../../utils/format';
import QueryState from '../common/QueryState.vue';
import ReactionBlock from './ReactionBlock.vue';
import ReactionDialog from './ReactionDialog.vue';
import EventsDialog from './EventsDialog.vue';

// По умолчанию в журнале открыта подвкладка «Объекты» (как в прототипе).
const reactionPane = ref<ReactionPane>('reaction');
const reactionSub = ref<ReactionSub>('objects');
const reactionOpen = ref(false);
const reaction = ref<InstanceType<typeof ReactionBlock> | null>(null);
const reactionToggle = computed(() => reaction.value?.toggleBtn ?? null);

const { data: mission, error, refetch } = useActiveIncident();
const dispatchLog = useIncidentDispatchLog();
const dispatchOpen = ref(false);
const dispatchOpenBtn = ref<HTMLButtonElement | null>(null);
</script>

<template>
  <QueryState v-if="!mission" :loading="!error" :error="error" @retry="refetch()" />
  <section v-else class="mission-log" aria-labelledby="mission-log-title">
    <!-- Заголовок — над обеими колонками: адрес слева и показатели справа начинаются на одном уровне. -->
    <div class="mission-log__heading"><h2 id="mission-log-title" class="mission-log__title" tabindex="-1">Карточка боевого выезда</h2></div>
    <div class="mission-log__column">
      <div class="mission-log__address">
        <span class="mission-log__address-pin"><svg aria-hidden="true" class="mission-log__address-icon" viewBox="0 0 24 24"><path d="M12 22s8-8.3 8-14A8 8 0 0 0 4 8c0 5.7 8 14 8 14Z" /><circle cx="12" cy="8" r="2.7" /></svg></span>
        <div class="mission-log__address-copy"><span class="mission-log__address-label">Адрес происшествия</span><strong class="mission-log__address-value">{{ mission.address }}</strong></div>
      </div>
      <ReactionBlock
        ref="reaction"
        v-model:pane="reactionPane"
        v-model:sub="reactionSub"
        id-prefix="journal"
        variant="journal"
        @expand="reactionOpen = true"
      />
    </div>
    <div class="mission-log__column">
      <div class="mission-log__indicators" aria-label="Показатели боевого выезда">
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value">{{ orDash(mission.rank) }}</strong><span class="mission-log__indicator-label">Ранг</span></div>
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value">{{ orDash(mission.areaM2) }} <small class="mission-log__indicator-unit">м²</small></strong><span class="mission-log__indicator-label">Площадь</span></div>
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value">{{ orDash(mission.crewCount) }} <small class="mission-log__indicator-unit">чел.</small></strong><span class="mission-log__indicator-label">Личный состав</span></div>
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value">{{ orDash(mission.vehicleCount) }} <small class="mission-log__indicator-unit">ед.</small></strong><span class="mission-log__indicator-label">Техника</span></div>
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value mission-log__indicator-value--time">{{ orDash(mission.extinguishTime) }}</strong><span class="mission-log__indicator-label">Время тушения</span></div>
      </div>
      <!-- Сведения о выезде — плитками того же вида, что показатели выше. -->
      <div class="mission-log__facts" role="group" aria-label="Сведения о боевом выезде">
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value mission-log__indicator-value--text">{{ mission.code }}</strong><span class="mission-log__indicator-label">Выезд</span></div>
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value mission-log__indicator-value--text">{{ formatDateTime(mission.createdAt) }}</strong><span class="mission-log__indicator-label">Создан</span></div>
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value mission-log__indicator-value--text">{{ mission.type }}</strong><span class="mission-log__indicator-label">Тип</span></div>
        <div class="mission-log__indicator"><strong class="mission-log__indicator-value mission-log__indicator-value--text">{{ mission.event }}</strong><span class="mission-log__indicator-label">Событие</span></div>
        <div class="mission-log__indicator">
          <strong class="mission-log__indicator-value mission-log__indicator-value--text mission-log__indicator-value--status"><svg aria-hidden="true" class="mission-log__status-icon" viewBox="0 0 16 16"><circle class="mission-log__status-icon-disc" cx="8" cy="8" r="7" /><path class="mission-log__status-icon-mark" d="m4.5 8.1 2.4 2.2 4.5-4.7" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" /></svg>{{ mission.status }}</strong>
          <span class="mission-log__indicator-label">Статус</span>
        </div>
        <div v-if="mission.isErroneous" class="mission-log__indicator"><strong class="mission-log__indicator-value mission-log__indicator-value--text">Ошибочный</strong><span class="mission-log__indicator-label">Отметка</span></div>
      </div>
      <section class="mission-log__dispatch" aria-labelledby="journal-dispatch-title">
        <div class="mission-log__dispatch-header">
          <h3 id="journal-dispatch-title" class="mission-log__dispatch-title">Журнал пункта связи подразделения</h3>
          <button ref="dispatchOpenBtn" class="mission-log__dispatch-expand" type="button" aria-haspopup="dialog" aria-label="Развернуть журнал пункта связи подразделения" @click="dispatchOpen = true">
            <svg aria-hidden="true" class="mission-log__dispatch-expand-icon" viewBox="0 0 24 24"><path d="M9 4H4v5m11 11h5v-5M4 4l6 6m10 10-6-6M15 4h5v5M20 4l-6 6" /></svg>
          </button>
        </div>
        <div class="mission-log__dispatch-scroll">
          <div class="mission-log__dispatch-list">
            <QueryState v-if="!dispatchLog.data.value" compact :loading="!dispatchLog.error.value" :error="dispatchLog.error.value" @retry="dispatchLog.refetch()" />
            <div v-for="(e, i) in dispatchLog.data.value" :key="i" class="mission-log__dispatch-entry">
              <div><div class="mission-log__dispatch-time">{{ formatDateTime(e.at) }}</div><div class="mission-log__dispatch-event">{{ e.title }}</div></div>
              <div class="mission-log__dispatch-operator">{{ e.detail }}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
    <ReactionDialog
      v-model:open="reactionOpen"
      v-model:pane="reactionPane"
      v-model:sub="reactionSub"
      id-prefix="journal-full"
      :return-focus="reactionToggle"
    />
    <EventsDialog v-model:open="dispatchOpen" kind="dispatch" :return-focus="dispatchOpenBtn" />
  </section>
</template>

<style lang="scss" scoped>
.mission-log {
  display: grid;
  grid-template-columns: minmax(0, 52fr) minmax(0, 48fr);
  align-content: start;
  align-items: start;
  gap: 8px 14px;
  min-width: 0;
  min-height: 100%;
  color: var(--ink);

  &__column {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  &__heading {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 36px;
  }

  &__title {
    color: var(--ink);
    font-size: 25px;
    font-weight: 750;
    letter-spacing: -.7px;
    line-height: 1.18;
  }

  &__address {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    min-height: 70px;
    padding: 11px 14px;
    border: 1px solid rgb(var(--white-rgb) / .92);
    border-radius: 16px;
    background: linear-gradient(115deg, var(--cold), var(--registry-divider));
    box-shadow: var(--mission-shadow);
  }

  &__address-pin {
    display: grid;
    flex: 0 0 24px;
    place-items: center;
    align-self: flex-start;
    width: 24px;
    height: 24px;
    color: var(--blue-43);
  }

  &__address-icon {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &__address-copy {
    flex: 1;
    min-width: 0;
  }

  &__address-label {
    display: block;
    margin-bottom: 5px;
    color: var(--mission-subtle);
    font-size: 12px;
  }

  &__address-value {
    display: block;
    font-size: 14px;
    font-weight: 650;
    line-height: 1.37;
  }

  &__indicators {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 8px;
  }

  // Сведения о выезде: те же плитки, три в ряд (текст длиннее чисел).
  &__facts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  &__status-icon {
    flex: 0 0 auto;
    width: 15px;
    height: 15px;
    fill: none;
  }

  &__status-icon-disc { fill: var(--green-64); }
  &__status-icon-mark { stroke: var(--white); }

  &__indicator {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 82px;
    padding: 11px 5px;
    border: 1px solid rgb(var(--white-rgb) / .9);
    border-radius: 13px;
    background: linear-gradient(150deg, var(--cold), var(--stage));
    box-shadow: 0 3px 11px rgb(var(--slate-31-rgb) / .1);
    text-align: center;
  }

  &__indicator-value {
    display: block;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -.5px;
    line-height: 1.2;
    white-space: nowrap;

    &--time {
      padding-top: 3px;
      font-size: 15px;
    }

    // Текстовые сведения (номер, дата, событие): мельче чисел и переносятся по словам.
    &--text {
      font-size: 14px;
      letter-spacing: -.2px;
      line-height: 1.25;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    &--status {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      color: var(--green-46);
    }
  }

  &__indicator-unit {
    font-size: 13px;
    font-weight: 700;
  }

  &__indicator-label {
    display: block;
    margin-top: 8px;
    color: var(--slate-45); // 4,6:1 на --cold
    font-size: 10px;
    line-height: 1.18;
  }

  // Высота карточки фиксирована: длинный журнал прокручивается внутри (__dispatch-scroll).
  &__dispatch {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    height: 402px;
    padding: 0 12px 12px;
    border: 1px solid rgb(var(--white-rgb) / .92);
    border-radius: 16px;
    background: linear-gradient(150deg, var(--white), var(--mist) 95%);
    box-shadow: var(--mission-shadow);
  }

  // Шапка вмещает кнопку «на весь экран» с одинаковыми отступами сверху, снизу и справа
  // (как у «Последних событий» на карточке выезда); заголовок — по центру кнопки.
  &__dispatch-header {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    min-height: $expand-corner-space;
    padding: 0 $expand-corner-space - 12px 0 2px;
  }

  &__dispatch-expand {
    @include expand-button;
    @include expand-button-light;
    @include expand-button-corner;
  }

  &__dispatch-expand-icon { @include expand-button-icon; }

  // Область прокрутки: скругление и тень — у списка внутри, полоса прокрутки — справа от него.
  &__dispatch-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    @include scrollbar-thin;
  }

  &__dispatch-title {
    margin: 0;
    color: var(--ink);
    font-size: 16px;
    font-weight: 750;
  }

  &__dispatch-list {
    overflow: hidden;
    border-radius: 12px;
    // Белый текст 11–13 px — только на --orange-action (контраст ≥ 4,5:1), см. STYLE-GUIDE.
    background: linear-gradient(110deg, var(--orange-action), var(--orange-action-hover));
    box-shadow: 0 4px 15px rgb(var(--orange-rgb) / .13);
  }

  &__dispatch-entry {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, .9fr);
    align-items: center;
    column-gap: 12px;
    min-height: 76px;
    padding: 11px 14px;
    color: var(--white);

    & + & { border-top: 1px solid rgb(var(--white-rgb) / .48); }
  }

  &__dispatch-time {
    margin-bottom: 5px;
    font-size: 11px;
    opacity: .94;
  }

  &__dispatch-event {
    font-size: 13px;
    font-weight: 750;
  }

  &__dispatch-operator {
    justify-self: end;
    font-size: 11px;
    line-height: 1.35;
    text-align: right;
    opacity: .98;
  }
}
</style>
