<script setup lang="ts">
// Полноэкранная карточка объекта защиты: 7 вкладок и карта справа.
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { ObjectDetail, WaterObject } from '../../api/types';
import { extraRows, locationRows, peopleRows, rankBadge } from './objectRows';
import LocationMap from '../map/LocationMap.vue';
import MapLegend from '../map/MapLegend.vue';
import { useOverlay } from '../../composables/useOverlay';
import { useTablist } from '../../composables/useTablist';
import ObjectInfoPanels from './ObjectInfoPanels.vue';
import EmptyState from '../common/EmptyState.vue';
import QueryState from '../common/QueryState.vue';
import ObjectBadges from './ObjectBadges.vue';
import InfoRow from './InfoRow.vue';
import type { ObjectFullTab } from './types';

const props = defineProps<{ open: boolean; detail: ObjectDetail | null; detailError: unknown; water: WaterObject[] }>();
const emit = defineEmits<{ close: []; map: [origin: HTMLElement]; retry: [] }>();

const isOpen = computed(() => props.open);
const mounted = ref(false);  // hidden=false
const visible = ref(false);  // модификатор --open (анимация)
const tab = ref<ObjectFullTab>('general');
const panels = ref<HTMLElement | null>(null);
const title = ref<HTMLElement | null>(null);
let hideTimer: number | undefined;

const tabs: { id: ObjectFullTab; label: string }[] = [
  { id: 'general', label: 'Общая\nинформация' }, { id: 'characteristics', label: 'Характеристики' },
  { id: 'contacts', label: 'Контакты' }, { id: 'attachments', label: 'Вложения' }, { id: 'history', label: 'История' },
  { id: 'people', label: 'Журнал\nучета людей' }, { id: 'work', label: 'Журнал\nучета работы' },
];
function select(id: ObjectFullTab) { tab.value = id; if (panels.value) panels.value.scrollTop = 0; }
const onTabKey = useTablist<ObjectFullTab>(() => tabs.map(t => t.id), select);

useOverlay(isOpen, () => emit('close'));

// Пока карточка открыта, шапка и область реестра неактивны (как в прототипе).
function setBackgroundInert(value: boolean) {
  for (const sel of ['#registry > header', '#registry-scroll']) {
    const el = document.querySelector<HTMLElement>(sel);
    if (el) el.inert = value;
  }
}
watch(isOpen, v => {
  clearTimeout(hideTimer);
  setBackgroundInert(v);
  if (v) {
    select('general');
    mounted.value = true;
    requestAnimationFrame(() => {
      if (!props.open) return; // закрыли раньше, чем начался кадр анимации
      visible.value = true;
      title.value?.focus({ preventScroll: true });
    });
  } else {
    visible.value = false;
    hideTimer = window.setTimeout(() => { mounted.value = false; }, 285);
  }
});
onBeforeUnmount(() => { clearTimeout(hideTimer); if (props.open) setBackgroundInert(false); });

</script>

<template>
  <Teleport defer to="#registry">
    <section class="object-full-screen" :class="{ 'object-full-screen--open': visible }"
      :hidden="!mounted" :inert="isOpen ? undefined : true" :aria-hidden="!isOpen" aria-labelledby="objects-full-title"
    >
      <div class="object-full-screen__main">
        <header class="object-full-screen__top">
          <div class="object-full-screen__heading-row">
            <h2 id="objects-full-title" ref="title" class="object-full-screen__title" tabindex="-1">{{ detail?.name }}</h2>
            <div class="object-full-screen__actions">
              <button class="object-full-screen__return" type="button" title="Вернуться в реестр объектов защиты" @click="emit('close')">Назад</button>
            </div>
          </div>
          <ObjectBadges v-if="detail" class="object-full-screen__badges" :rank="rankBadge(detail)" :type="detail.type" :state="detail.state" variant="full" />
        </header>
        <nav class="object-full-screen__tabs" role="tablist" aria-label="Подробная информация об объекте">
          <button
            v-for="t in tabs" :id="`objects-full-tab-${t.id}`" :key="t.id"
            class="object-full-screen__tab" role="tab" type="button"
            :aria-selected="tab === t.id" :aria-controls="`objects-full-panel-${t.id}`" :tabindex="tab === t.id ? 0 : -1"
            @click="select(t.id)" @keydown="onTabKey($event, t.id)"
          >{{ t.label }}</button>
        </nav>
        <div ref="panels" class="object-full-screen__panels">
          <section :id="`objects-full-panel-${tab}`" class="object-full-screen__panel" role="tabpanel" :aria-labelledby="`objects-full-tab-${tab}`">
            <!-- Сведения объекта ещё не пришли (загрузка, нет сети) или не загрузились. -->
            <QueryState v-if="!detail" :loading="!detailError" :error="detailError" @retry="emit('retry')" />
            <div v-else-if="tab === 'general'" class="object-full-screen__cards">
              <article class="object-full-screen__card">
                <h3 class="object-full-screen__card-heading"><svg class="object-full-screen__card-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s7-7.5 7-12A7 7 0 0 0 5 9c0 4.5 7 12 7 12Z" /><circle cx="12" cy="9" r="2.3" /></svg> Местоположение</h3>
                <div class="object-full-screen__card-content">
                  <div class="object-full-screen__address">{{ detail?.address }}</div>
                  <InfoRow v-for="r in detail ? locationRows(detail) : []" :key="r.key" :label="r.key" :value="r.value" variant="wide" />
                </div>
              </article>
              <article class="object-full-screen__card">
                <h3 class="object-full-screen__card-heading"><svg class="object-full-screen__card-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" /></svg> Дополнительные характеристики</h3>
                <div class="object-full-screen__card-content">
                  <InfoRow v-for="r in detail ? extraRows(detail) : []" :key="r.key" :label="r.key" :value="r.value" variant="wide" />
                </div>
              </article>
              <article class="object-full-screen__card">
                <h3 class="object-full-screen__card-heading"><svg class="object-full-screen__card-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2 19v-2a6 6 0 0 1 12 0v2H2Zm13 0h7v-2a4.5 4.5 0 0 0-5-4.5" /></svg> Пребывание людей</h3>
                <div class="object-full-screen__card-content">
                  <InfoRow v-for="r in detail ? peopleRows(detail) : []" :key="r.key" :label="r.key" :value="r.value" variant="wide" />
                </div>
              </article>
              <article class="object-full-screen__card">
                <h3 class="object-full-screen__card-heading"><svg class="object-full-screen__card-icon" aria-hidden="true" viewBox="0 0 24 24"><rect height="18" rx="2" width="14" x="5" y="3" /><path d="M9 8h6M9 12h6M9 16h4" /></svg> Примечание</h3>
                <div class="object-full-screen__card-content object-full-screen__card-content--note">{{ detail?.note || '–' }}</div>
              </article>
            </div>
            <EmptyState v-else-if="tab === 'work'" size="large" />
            <ObjectInfoPanels v-else :panel="tab" :detail="detail" variant="full" />
          </section>
        </div>
      </div>
      <aside class="object-full-screen__side" aria-label="Карта и сведения об объекте">
        <div class="object-full-screen__map-box" aria-label="Статичная схема расположения объекта">
          <LocationMap v-if="mounted && detail" class="object-full-screen__map" :center="detail.location" :zoom="15" :water="water" title="Карта — расположение объекта и водоисточники" />
          <button class="object-full-screen__map-expand" type="button" aria-haspopup="dialog" aria-label="Развернуть карту" title="Развернуть карту" @click="emit('map', $event.currentTarget as HTMLElement)"><svg class="object-full-screen__map-expand-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 4H4v5M4 4l6 6M15 4h5v5M20 4l-6 6M9 20H4v-5M4 20l6-6M15 20h5v-5M20 20l-6-6" /></svg></button>
        </div>
        <MapLegend v-if="water.length" class="object-full-screen__legend" plain />
        <div class="object-full-screen__side-info">
          <div class="object-full-screen__side-line"><span>Общая информация</span><strong class="object-full-screen__side-value">{{ detail?.name }}</strong></div>
          <div class="object-full-screen__side-line"><span>Тип объекта</span><strong class="object-full-screen__side-value">{{ detail?.type }}</strong></div>
        </div>
      </aside>
    </section>
  </Teleport>
</template>

<style lang="scss" scoped>
// Подробный экран объекта поверх реестра.
.object-full-screen {
  position: absolute;
  z-index: 60;
  inset: 0;
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 1.92fr);
  column-gap: 22px;
  padding: 18px 22px 20px;
  overflow-x: hidden;
  overflow-y: auto;
  background:
    radial-gradient(ellipse at 65% 0%, var(--white) 0%, transparent 53%),
    linear-gradient(115deg, var(--stage), var(--mist) 64%, var(--mist));
  color: var(--ink);
  opacity: 0;
  transform: translateX(22px);
  transition: opacity 280ms ease, transform 280ms ease;
  @include scrollbar-thin(var(--slate-77));

  &--open {
    opacity: 1;
    transform: none;
  }

  &__main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  &__top { flex: 0 0 auto; }

  &__heading-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
  }

  &__title {
    margin: 0;
    color: var(--slate-9);
    font-size: 26px;
    font-weight: 800;
    line-height: 1.22;
    letter-spacing: -.8px;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  // «Назад» — оранжевая кнопка того же вида, что «Подробнее» в карточке объекта (ObjectModal).
  &__return {
    flex: 0 0 auto;
    min-width: 146px;
    height: 45px;
    padding: 0 22px;
    border: 0;
    border-radius: 999px;
    // Белый текст — только на --orange-action (контраст ≥ 4,5:1), см. STYLE-GUIDE.
    background: linear-gradient(105deg, var(--orange-action), var(--orange-action-hover));
    box-shadow: 0 5px 11px rgb(var(--orange-rgb) / .17);
    color: var(--white);
    font-size: 15px;
    font-weight: 600;

    @include pressed { filter: brightness(.97); }
  }

  // Корень ObjectBadges: только отступ от заголовка.
  &__badges { margin-top: -2px; }

  &__tabs {
    display: grid;
    flex: 0 0 65px;
    grid-template-columns: 1.13fr 1.22fr .9fr .85fr .75fr 1.12fr 1.15fr;
    min-height: 65px;
    margin-top: 9px;
    border-bottom: 1px solid var(--slate-90);
  }

  &__tab {
    position: relative;
    min-width: 0;
    padding: 6px 4px;
    border: 0;
    border-radius: 13px 13px 0 0;
    background: transparent;
    color: var(--slate-45);
    font-size: 12px;
    font-weight: 500;
    line-height: 1.28;
    text-align: center;
    white-space: pre-line;

    &:not([aria-selected='true']) {
      @include pressed {
        background: var(--mist);
        color: var(--slate-20);
      }
    }

    &[aria-selected='true'] {
      background: linear-gradient(180deg, rgb(var(--white-rgb) / .73), rgb(var(--stage-rgb) / .5));
      color: var(--slate-9);
      font-weight: 750;

      &::after {
        content: '';
        position: absolute;
        right: 0;
        bottom: -1px;
        left: 0;
        height: 3px;
        border-radius: 4px;
        background: var(--orange);
      }
    }
  }

  &__panels {
    flex: 1 1 auto;
    min-height: 0;
    padding-top: 16px;
    overflow-x: hidden;
    overflow-y: auto;
    @include scrollbar-thin(var(--slate-77));
  }

  &__panel { min-height: 100%; }

  // Общая информация: четыре карточки сведений.
  &__cards {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: minmax(190px, auto) minmax(126px, auto);
    gap: 16px;
  }

  &__card {
    min-width: 0;
    overflow: hidden;
    border: 1px solid var(--mist);
    border-radius: 12px;
    background: linear-gradient(139deg, var(--stage), var(--cold) 78%, var(--registry-divider));
  }

  &__card-heading {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 35px;
    margin: 14px 0; // как у заголовка h3 в прототипе (1em)
    padding: 7px 15px;
    background: linear-gradient(115deg, var(--cold), var(--cold));
    color: var(--slate-9);
    font-size: 14px;
    font-weight: 700;
    line-height: 1.25;
  }

  &__card-icon {
    flex: 0 0 19px;
    width: 19px;
    height: 19px;
    fill: none;
    stroke: var(--blue-44);
    stroke-width: 1.85;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &__card-content {
    padding: 11px 15px 12px;

    &--note {
      padding-top: 4px;
      color: var(--slate-20);
      font-size: 12.5px;
      line-height: 1.48;
    }
  }

  &__address {
    display: flex;
    align-items: center;
    min-height: 56px;
    margin-bottom: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--objects-border);
    color: var(--ink);
    font-size: 16px;
    font-weight: 750;
    line-height: 1.28;
  }

  // Правая колонка: карта и краткие сведения.
  &__side {
    align-self: start;
    min-width: 0;
    min-height: 0;
    padding: 12px;
    border: 1px solid var(--cold);
    border-radius: 14px;
    background: linear-gradient(145deg, var(--mist), var(--mist) 70%, var(--cold));
    box-shadow: 0 4px 14px rgb(var(--slate-52-rgb) / .08);
  }

  &__map-box {
    position: relative;
    width: 100%;
    aspect-ratio: 1.39;
    overflow: hidden;
    border: 1px solid var(--white);
    border-radius: 11px;
    background: var(--green-91);
  }

  // Корень LocationMap заполняет рамку.
  &__map {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }

  // 44 px — минимальная область касания (раньше кнопка была декоративной, 42 px).
  &__map-expand {
    @include expand-button;
    @include expand-button-light;
    @include expand-button-corner;
    // Над слоями Leaflet маленькой карты.
    z-index: 1000;
  }

  &__map-expand-icon { @include expand-button-icon; }

  // Легенда под картой: что значат маркеры.
  &__legend { padding: 10px 13px 0; }

  &__side-info { padding: 10px 13px 0; }

  &__side-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 57px;
    padding: 10px 3px;
    border-bottom: 1px solid var(--slate-90);
    color: var(--slate-20);
    font-size: 13px;
    font-weight: 500;

    &:last-child { border-bottom: 0; }
  }

  &__side-value {
    color: var(--ink);
    font-size: 16px;
    font-weight: 750;
    text-align: right;
  }
}
</style>
