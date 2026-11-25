<script setup lang="ts">
// Красная карточка тревоги: колокол, таймер с момента вызова, данные выезда, переход в журнал.
import { computed } from 'vue';
import { useAppStore } from '../../stores/app';
import type { Incident } from '../../api/types';
import { useElapsed } from '../../composables/useElapsed';
import { formatDateTime, orDash } from '../../utils/format';

const props = defineProps<{ incident: Incident }>();
const app = useAppStore();
// Момент вызова — с сервера: таймер не сбрасывается ни при смене вкладки, ни при перезапуске приложения.
const elapsed = useElapsed(computed(() => Date.parse(props.incident.calledAt)));
const metric = (value: number | null, unit: string) => `${orDash(value)} ${unit}`;
</script>

<template>
  <section class="mission-alarm-card" aria-labelledby="home-alarm-title">
    <div class="mission-alarm-card__top">
      <div aria-hidden="true" class="mission-alarm-card__bell">
        <span class="mission-alarm-card__bell-ring" /><span class="mission-alarm-card__bell-ring mission-alarm-card__bell-ring--delayed" />
        <svg class="mission-alarm-card__bell-icon" viewBox="0 0 24 24"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
      </div>
      <div class="mission-alarm-card__heading">
        <span class="mission-alarm-card__word">Внимание</span>
        <span class="mission-alarm-card__sub">Новый боевой выезд — требуется реагирование</span>
      </div>
      <div class="mission-alarm-card__timer"><span class="mission-alarm-card__timer-label">С момента вызова</span><strong class="mission-alarm-card__timer-value" role="timer" aria-live="off">{{ elapsed }}</strong></div>
    </div>
    <h3 id="home-alarm-title" class="mission-alarm-card__code">{{ incident.code }}</h3>
    <div class="mission-alarm-card__tags"><span class="mission-alarm-card__tag">{{ incident.type }}</span><span class="mission-alarm-card__tag">Ранг {{ orDash(incident.rank) }}</span><span class="mission-alarm-card__tag">{{ formatDateTime(incident.createdAt) }}</span></div>
    <p class="mission-alarm-card__event">{{ incident.event }}</p>
    <div class="mission-alarm-card__address">
      <svg aria-hidden="true" class="mission-alarm-card__address-icon" viewBox="0 0 24 24"><path d="M12 22s8-8.3 8-14A8 8 0 0 0 4 8c0 5.7 8 14 8 14Z" /><circle cx="12" cy="8" r="2.7" /></svg>
      <div class="mission-alarm-card__address-copy"><span class="mission-alarm-card__address-label">Адрес происшествия</span><strong class="mission-alarm-card__address-value">{{ incident.address }}</strong></div>
    </div>
    <div class="mission-alarm-card__metrics" aria-label="Показатели выезда">
      <div class="mission-alarm-card__metric"><strong class="mission-alarm-card__metric-value">{{ orDash(incident.rank) }}</strong><span class="mission-alarm-card__metric-label">ранг</span></div>
      <div class="mission-alarm-card__metric"><strong class="mission-alarm-card__metric-value">{{ metric(incident.areaM2, 'м²') }}</strong><span class="mission-alarm-card__metric-label">площадь</span></div>
      <div class="mission-alarm-card__metric"><strong class="mission-alarm-card__metric-value">{{ metric(incident.crewCount, 'чел.') }}</strong><span class="mission-alarm-card__metric-label">личный<br />состав</span></div>
      <div class="mission-alarm-card__metric"><strong class="mission-alarm-card__metric-value">{{ metric(incident.vehicleCount, 'ед.') }}</strong><span class="mission-alarm-card__metric-label">техника</span></div>
      <button class="mission-alarm-card__journal-button" type="button" @click="app.openMissionLog()">Журнал боевого выезда</button>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.mission-alarm-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 348px;
  padding: 18px 20px 19px;
  border-radius: 17px;
  background:
    radial-gradient(circle at 84% 16%, rgb(var(--amber-84-rgb) / .3) 0%, rgb(var(--ink-rgb) / 0) 24%),
    radial-gradient(circle at 15% 14%, rgb(var(--white-rgb) / .08) 0%, rgb(var(--ink-rgb) / 0) 20%),
    linear-gradient(103deg, var(--red-39) 0%, var(--red-46) 43%, var(--ember) 100%);
  box-shadow: 0 14px 30px rgb(var(--red-40-rgb) / .26), inset 0 1px 0 rgb(var(--white-rgb) / .16);
  color: var(--white);

  &__top {
    display: grid;
    grid-template-columns: 53px minmax(0, 1fr) max-content;
    align-items: center;
    gap: 14px 12px;
    min-height: 51px;
  }

  &__bell {
    position: relative;
    display: grid;
    place-items: center;
    width: 53px;
    height: 53px;
    border: 2px solid rgb(var(--white-rgb) / .38);
    border-radius: 50%;
    background: rgb(var(--white-rgb) / .1);
    box-shadow: inset 0 0 0 1px rgb(var(--white-rgb) / .08);
  }

  &__bell-ring {
    position: absolute;
    inset: 0;
    border: 2px solid rgb(var(--white-rgb) / .7);
    border-radius: 50%;
    opacity: 0;
    animation: pulse 2s ease-out infinite;

    &--delayed { animation-delay: 1s; }
  }

  &__bell-icon {
    width: 29px;
    height: 29px;
    fill: none;
    stroke: var(--white);
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
    transform-origin: 50% 8%;
    animation: bell-ring 2.6s ease-in-out infinite;
  }

  &__heading { min-width: 0; }

  &__word {
    display: block;
    font-size: 21px;
    font-weight: 800;
    line-height: 1.12;
  }

  &__sub {
    display: block;
    margin-top: 4px;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  &__timer {
    padding: 8px 14px 7px;
    border-radius: 16px;
    background: rgb(var(--red-32-rgb) / .34);
    box-shadow: inset 0 1px 0 rgb(var(--white-rgb) / .08);
    text-align: right;
    white-space: nowrap;
    backdrop-filter: blur(4px);
  }

  &__timer-label {
    display: block;
    font-size: 11px;
  }

  &__timer-value {
    display: block;
    margin-top: 1px;
    font-size: 28px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    letter-spacing: -.6px;
    line-height: 1.1;
  }

  &__code {
    margin: 7px 0 0;
    font-size: 38px;
    font-weight: 800;
    letter-spacing: -.95px;
    line-height: 1.08;
    overflow-wrap: anywhere;
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-top: 6px;
  }

  &__tag {
    padding: 4px 11px;
    border: 1px solid rgb(var(--white-rgb) / .42);
    border-radius: 99px;
    background: rgb(var(--white-rgb) / .14);
    box-shadow: inset 0 1px 0 rgb(var(--white-rgb) / .08);
    font-size: 13px;
    font-weight: 700;
    line-height: 1.1;
  }

  &__event {
    margin-top: 8px;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.35;
  }

  &__address {
    display: flex;
    align-items: center;
    gap: 9px;
    min-height: 49px;
    margin-top: 10px;
    padding: 10px 13px;
    border-radius: 14px;
    background: linear-gradient(120deg, rgb(var(--red-32-rgb) / .36), rgb(var(--red-32-rgb) / .26));
    box-shadow: inset 0 1px 0 rgb(var(--white-rgb) / .1);
  }

  &__address-icon {
    flex: 0 0 19px;
    width: 19px;
    height: 21px;
    fill: none;
    stroke: var(--white);
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &__address-copy { min-width: 0; }

  &__address-label {
    display: block;
    font-size: 11px;
    line-height: 1.1;
  }

  &__address-value {
    display: block;
    margin-top: 3px;
    font-size: 13px;
    font-weight: 650;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(0, 1.63fr);
    align-items: stretch;
    gap: 5px;
    margin-top: auto;
    padding-top: 16px;
  }

  &__metric {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 0;
    min-height: 55px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: linear-gradient(180deg, var(--white), var(--objects-border));
    color: var(--ink);
    text-align: center;
  }

  &__metric-value {
    font-size: 20px;
    font-weight: 800;
    line-height: 1.13;
    white-space: nowrap;
  }

  &__metric-label {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.12;
  }

  &__journal-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 55px;
    padding: 5px;
    border: 1px solid rgb(var(--white-rgb) / .44);
    border-radius: 12px;
    background: linear-gradient(118deg, rgb(var(--red-38-rgb) / .96), rgb(var(--red-40-rgb) / .96));
    box-shadow: inset 0 1px 0 rgb(var(--white-rgb) / .08);
    color: var(--white);
    font-size: 16px;
    font-weight: 750;
    line-height: 1.1;
    transition: background .18s, transform .18s, box-shadow .18s;

    @include pressed { background: linear-gradient(118deg, var(--red-41), var(--red-49)); }
    &:focus-visible { @include focus-ring(3px, 3px, var(--white)); }
  }
}

@keyframes pulse {
  0% { transform: scale(.6); opacity: .85; }
  100% { transform: scale(1.5); opacity: 0; }
}

@keyframes bell-ring {
  0%, 62%, 100% { transform: rotate(0); }
  6% { transform: rotate(15deg); }
  14% { transform: rotate(-13deg); }
  22% { transform: rotate(10deg); }
  30% { transform: rotate(-8deg); }
  38% { transform: rotate(5deg); }
  46% { transform: rotate(-3deg); }
}
</style>
