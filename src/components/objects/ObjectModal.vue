<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { ObjectDetail, ProtectedObject, WaterObject } from '../../api/types';
import { orDash, yesNo } from '../../utils/format';
import { rankBadge } from './objectRows';
import QueryState from '../common/QueryState.vue';
import { ApiError } from '../../api';
import LocationMap from '../map/LocationMap.vue';
import MapLegend from '../map/MapLegend.vue';
import { useOverlay } from '../../composables/useOverlay';
import { useTablist } from '../../composables/useTablist';
import ObjectInfoPanels from './ObjectInfoPanels.vue';
import ObjectBadges from './ObjectBadges.vue';
import type { ObjectTab } from './types';
import CloseIcon from '../common/CloseIcon.vue';

/** object — строка реестра (видна сразу); detail — полные сведения, приходят отдельным запросом. */
const props = defineProps<{
  object: ProtectedObject | null;
  detail: ObjectDetail | null;
  detailError: unknown;
  columns: string[];
  /** Водоисточники вокруг объекта. */
  water: WaterObject[];
}>();
const emit = defineEmits<{ close: []; more: []; map: [origin: HTMLElement]; retry: [] }>();

const isOpen = computed(() => props.object !== null);
/** Полные сведения именно об открытом объекте. */
const d = computed(() => (props.detail && props.detail.id === props.object?.id ? props.detail : null));
/** Полной карточки у объекта нет (404): как в макете, только сводка из строки реестра, без ошибки. */
const noCard = computed(() => props.detailError instanceof ApiError && props.detailError.status === 404);
const tab = ref<ObjectTab>('general');
const body = ref<HTMLElement | null>(null);
const closeBtn = ref<HTMLButtonElement | null>(null);

const tabs: { id: ObjectTab; label: string }[] = [
  { id: 'general', label: 'Общая\nинформация' }, { id: 'characteristics', label: 'Характеристики' },
  { id: 'contacts', label: 'Контакты' }, { id: 'attachments', label: 'Вложения' },
  { id: 'history', label: 'История' }, { id: 'people', label: 'Журнал учета\nлюдей' },
];
function select(id: ObjectTab) { tab.value = id; if (body.value) body.value.scrollTop = 0; }
const onTabKey = useTablist<ObjectTab>(() => tabs.map(t => t.id), select);

useOverlay(isOpen, () => emit('close'));
watch(isOpen, v => { if (v) { select('general'); nextTick(() => closeBtn.value?.focus({ preventScroll: true })); } });

const summary = computed(() => {
  const o = props.object;
  if (!o) return [];
  const values = [o.id, o.name, o.type, o.address, o.state, yesNo(o.guarded), orDash(o.people), orDash(o.fireRank), orDash(o.floors), yesNo(o.gas), orDash(o.power)];
  return props.columns.map((label, i) => [label, String(values[i])]);
});
</script>

<template>
  <Teleport defer to="#registry">
    <div class="object-modal" :class="{ 'object-modal--open': isOpen }" :aria-hidden="!isOpen" :inert="isOpen ? undefined : true">
      <div aria-hidden="true" class="object-modal__backdrop" @click="emit('close')" />
      <section class="object-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="objects-modal-title">
        <header class="object-modal__head">
          <h2 id="objects-modal-title" class="object-modal__title">{{ d?.name ?? object?.name }}</h2>
          <button ref="closeBtn" class="object-modal__close" type="button" aria-label="Закрыть карточку объекта" @click="emit('close')"><CloseIcon /></button>
          <ObjectBadges v-if="d" class="object-modal__badges" :rank="rankBadge(d)" :type="d.type" :state="d.state" />
        </header>

        <!-- Пока полные сведения загружаются (или не загрузились) — сведения из строки реестра. -->
        <div v-if="!d" class="object-modal__summary">
          <p class="object-modal__summary-kicker">Карточка выбранного объекта</p>
          <dl class="object-modal__fields">
            <template v-for="[k, v] in summary" :key="k"><dt class="object-modal__field-name">{{ k }}</dt><dd class="object-modal__field-value">{{ v }}</dd></template>
          </dl>
          <QueryState v-if="!noCard" class="object-modal__summary-state" compact :loading="isOpen && !detailError" :error="detailError" @retry="emit('retry')" />
        </div>

        <template v-else>
          <div class="object-modal__tabs" role="tablist" aria-label="Сведения об объекте защиты">
            <button
              v-for="t in tabs" :id="`objects-tab-${t.id}`" :key="t.id"
              class="object-modal__tab" role="tab" type="button"
              :aria-selected="tab === t.id" :aria-controls="`objects-panel-${t.id}`" :tabindex="tab === t.id ? 0 : -1"
              @click="select(t.id)" @keydown="onTabKey($event, t.id)"
            >{{ t.label }}</button>
          </div>
          <div ref="body" class="object-modal__body">
            <section :id="`objects-panel-${tab}`" class="object-modal__panel" role="tabpanel" :aria-labelledby="`objects-tab-${tab}`">
              <template v-if="tab === 'general'">
                <div class="object-modal__map-box" aria-label="Статичная карта расположения объекта">
                  <LocationMap v-if="isOpen" class="object-modal__map" :center="d.location" :zoom="15" :water="water" title="Карта — местоположение объекта и водоисточники" />
                  <button class="object-modal__map-expand" type="button" aria-haspopup="dialog" aria-label="Развернуть карту" title="Развернуть карту" @click="emit('map', $event.currentTarget as HTMLElement)"><svg class="object-modal__map-expand-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 4H4v5M4 4l6 6M15 4h5v5M20 4l-6 6M9 20H4v-5M4 20l6-6M15 20h5v-5M20 20l-6-6" /></svg></button>
                </div>
                <MapLegend v-if="water.length" class="object-modal__legend" plain />
                <div class="object-modal__location"><div class="object-modal__location-label">Местоположение</div><div class="object-modal__location-text">{{ d.address }}</div></div>
              </template>
              <ObjectInfoPanels v-else :panel="tab" :detail="d" />
            </section>
          </div>
          <footer class="object-modal__footer"><button class="object-modal__more" type="button" @click="emit('more')">Подробнее</button></footer>
        </template>
      </section>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
// Слой и правостороннее модальное окно карточки объекта.
.object-modal {
  position: absolute;
  z-index: 35;
  inset: 0;
  visibility: hidden;
  pointer-events: none;
  transition: visibility 0s linear 260ms;

  &--open {
    visibility: visible;
    pointer-events: auto;
    transition-delay: 0s;
  }

  &__backdrop {
    position: absolute;
    inset: 0;
    background: rgb(var(--slate-31-rgb) / .13);
    backdrop-filter: blur(1.1px);
    opacity: 0;
    transition: opacity 260ms;
  }

  &--open &__backdrop { opacity: 1; }

  &__dialog {
    position: absolute;
    top: 124px;
    right: 13px;
    bottom: 12px;
    display: flex;
    flex-direction: column;
    width: min(760px, calc(100% - 28px));
    overflow: hidden;
    border: 1px solid rgb(var(--white-rgb) / .98);
    border-radius: 21px;
    background: linear-gradient(145deg, var(--white), var(--slate-98) 65%, var(--white));
    box-shadow: 0 18px 36px rgb(var(--slate-20-rgb) / .3), 0 3px 8px rgb(var(--slate-20-rgb) / .12);
    opacity: 0;
    transform: translateX(23px) scale(.992);
    transition: opacity 260ms, transform 260ms;
  }

  &--open &__dialog {
    opacity: 1;
    transform: none;
  }

  &__head {
    position: relative;
    flex: 0 0 auto;
    padding: 17px 19px 4px;
  }

  &__title {
    max-width: calc(100% - 57px);
    color: var(--slate-9);
    font-size: 26px;
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -.9px;
  }

  &__close {
    position: absolute;
    top: 12px;
    right: 18px;
    display: grid;
    place-items: center;
    width: 43px;
    height: 43px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--mist);
    box-shadow: 0 2px 8px rgb(var(--slate-25-rgb) / .11);
    color: var(--slate-20);
    font-size: 27px;
    font-weight: 400;
    line-height: 1;

    @include touch-target($position: null);

    @include pressed { background: var(--registry-peach); }
  }

  // Корень ObjectBadges: только отступ от заголовка.
  &__badges { margin-top: 9px; }

  // Краткая карточка: сведения из строки таблицы.
  &__summary {
    min-height: 200px;
    margin: 18px 22px 20px;
    padding: 22px 24px;
    overflow: auto;
    border-radius: 15px;
    background: var(--registry-divider);
  }

  &__summary-kicker {
    margin: 0 0 14px;
    font-size: 15px;
    font-weight: 700;
  }

  &__fields {
    display: grid;
    grid-template-columns: 160px 1fr;
    gap: 10px;
    margin: 0;
  }

  &__field-name {
    color: var(--slate-45);
    font-size: 13px;
  }

  &__field-value {
    margin: 0;
    font-size: 13px;
    font-weight: 650;
    overflow-wrap: anywhere;
  }

  &__summary-state {
    margin: 20px 0 0;
    padding-top: 12px;
    border-top: 1px solid var(--objects-border);
    color: var(--slate-47);
    font-size: 12px;
    line-height: 1.45;
  }

  &__tabs {
    display: grid;
    flex: 0 0 62px;
    grid-template-columns: 1.19fr 1.2fr .87fr .83fr .78fr 1.24fr;
    align-items: stretch;
    gap: 0;
    height: 62px;
    margin: 5px 17px 0;
    border-bottom: 1px solid var(--objects-border);
  }

  &__tab {
    position: relative;
    min-width: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--slate-47);
    font-size: 12.3px;
    font-weight: 500;
    line-height: 1.28;
    text-align: center;
    white-space: pre-line;

    &:not([aria-selected='true']) {
      @include pressed {
        background: var(--stage);
        color: var(--slate-25);
      }
    }

    &[aria-selected='true'] {
      color: var(--slate-9);
      font-weight: 700;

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

  &__body {
    flex: 1 1 auto;
    min-height: 0;
    padding: 14px 19px 0;
    overflow-x: hidden;
    overflow-y: auto;
    @include scrollbar-thin(var(--line));
  }

  &__panel { min-height: 100%; }

  &__footer {
    flex: 0 0 auto;
    padding: 10px 19px 17px;
  }

  &__more {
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

  // Общая информация: карта местоположения и адрес.
  &__map-box {
    position: relative;
    height: 210px;
    overflow: hidden;
    border: 1px solid var(--white);
    border-radius: 15px;
    background: var(--green-91);
    box-shadow: 0 4px 11px rgb(var(--blue-43-rgb) / .13);
  }

  // Корень LocationMap заполняет рамку.
  &__map {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }

  // 44 px — минимальная область касания (раньше кнопка была декоративной, 39 px).
  &__map-expand {
    @include expand-button;
    @include expand-button-light;
    @include expand-button-corner;
    // Над слоями Leaflet маленькой карты.
    z-index: 1000;
  }

  &__map-expand-icon { @include expand-button-icon; }

  // Легенда под картой (на карте места мало): что значат маркеры.
  &__legend { margin: 10px 4px 0; }

  &__location {
    min-height: 75px;
    margin-top: 14px;
    padding: 14px 18px;
    border-radius: 15px;
    background: linear-gradient(125deg, var(--mist), var(--cold));
    color: var(--slate-20);
  }

  &__location-label {
    color: var(--slate-47);
    font-size: 14px;
  }

  &__location-text {
    margin-top: 8px;
    font-size: 17px;
    font-weight: 600;
  }
}
</style>
