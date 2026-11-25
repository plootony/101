<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { Trip } from '../../api/types';
import { useOverlay } from '../../composables/useOverlay';
import { formatDateTime, orDash } from '../../utils/format';
import CloseIcon from '../common/CloseIcon.vue';

const props = defineProps<{ trip: Trip | null }>();
const emit = defineEmits<{ close: [] }>();
const closeBtn = ref<HTMLButtonElement | null>(null);
const isOpen = computed(() => props.trip !== null);
useOverlay(isOpen, () => emit('close'));
watch(isOpen, v => { if (v) nextTick(() => closeBtn.value?.focus({ preventScroll: true })); });

const fields = computed(() => {
  const t = props.trip;
  if (!t) return [];
  return [['№', String(t.id)], ['Дата и время', formatDateTime(t.startedAt)], ['Статус', t.status], ['Тип события', t.type],
    ['Ранг', orDash(t.rank)], ['Время ликвидации', orDash(t.duration)], ['ПСЧ', t.unit], ['Адрес', t.address]];
});
</script>

<template>
  <!-- Teleport: панель в прототипе — прямой потомок экрана реестра, вне прокрутки. -->
  <Teleport defer to="#registry">
    <aside class="trip-detail-panel" :class="{ 'trip-detail-panel--open': isOpen }" :aria-hidden="!isOpen" :inert="isOpen ? undefined : true" aria-labelledby="detail-title">
      <div class="trip-detail-panel__top">
        <h2 id="detail-title" class="trip-detail-panel__title">Карточка выезда</h2>
        <button ref="closeBtn" class="trip-detail-panel__close" type="button" aria-label="Закрыть карточку выезда" @click="emit('close')"><CloseIcon /></button>
      </div>
      <dl class="trip-detail-panel__data">
        <template v-for="[k, v] in fields" :key="k"><dt class="trip-detail-panel__term">{{ k }}</dt><dd class="trip-detail-panel__value">{{ v }}</dd></template>
      </dl>
    </aside>
  </Teleport>
</template>

<style lang="scss" scoped>
// Выезжает справа поверх реестра, под шапкой экрана (118px).
.trip-detail-panel {
  position: absolute;
  top: 118px;
  right: 0;
  bottom: 0;
  z-index: 18;
  width: 400px;
  padding: 28px;
  overflow-y: auto;
  border-left: 1px solid var(--registry-divider);
  border-radius: 22px 0 0 0;
  background: var(--white);
  box-shadow: -15px 0 36px rgb(var(--slate-25-rgb) / .12);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateX(100%);
  transition: opacity var(--duration), transform var(--duration), visibility 0s linear var(--duration);

  &--open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateX(0);
    transition-delay: 0s;
  }

  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
  }

  &__title {
    font-size: 24px;
    letter-spacing: -.6px;
  }

  // Внутренние отступы кнопки — браузерные, как в макете.
  &__close {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: 10px;
    background: var(--stage);
    font-size: 23px;

    @include touch-target;

    @include pressed { background: var(--registry-peach); }
  }

  &__data { margin: 24px 0 0; }

  &__term {
    margin-top: 16px;
    color: var(--registry-muted);
    font-size: 13px;
  }

  &__value {
    margin: 4px 0 0;
    font-size: 16px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
}
</style>
