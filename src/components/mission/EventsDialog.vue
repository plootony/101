<script setup lang="ts">
// Развёрнутый список событий выезда: «Последние события» (карточка выезда) или
// «Журнал пункта связи подразделения» (журнал выезда). Источник задаётся один раз — kind.
import { nextTick, ref, toRef, watch } from 'vue';
import { useIncidentDispatchLog, useIncidentEvents } from '../../queries/incident';
import QueryState from '../common/QueryState.vue';
import { useOverlay } from '../../composables/useOverlay';
import EventList from './EventList.vue';
import CloseIcon from '../common/CloseIcon.vue';

const props = withDefaults(defineProps<{
  open: boolean;
  returnFocus: HTMLElement | null;
  kind?: 'events' | 'dispatch';
}>(), { kind: 'events' });

const TEXT = {
  events: { id: 'home-events', kicker: 'Журнал пункта связи подразделения', title: 'Последние события', close: 'Закрыть журнал событий' },
  dispatch: { id: 'journal-dispatch', kicker: 'Карточка боевого выезда', title: 'Журнал пункта связи подразделения', close: 'Закрыть журнал пункта связи' },
} as const;
// kind у экземпляра не меняется: запрашиваем только нужный список.
const text = TEXT[props.kind];
const events = props.kind === 'dispatch' ? useIncidentDispatchLog() : useIncidentEvents();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();
const closeBtn = ref<HTMLButtonElement | null>(null);

function close() {
  emit('update:open', false);
  nextTick(() => props.returnFocus?.focus({ preventScroll: true }));
}
useOverlay(toRef(props, 'open'), close);
watch(() => props.open, v => { if (v) nextTick(() => closeBtn.value?.focus({ preventScroll: true })); });
</script>

<template>
  <Teleport defer to="#registry">
    <div :id="`${text.id}-overlay`" class="events-dialog" :class="{ 'events-dialog--open': open }" :aria-hidden="!open" :inert="open ? undefined : true" role="presentation">
      <div class="events-dialog__shade" @click="close" />
      <section class="events-dialog__panel" role="dialog" aria-modal="true" :aria-labelledby="`${text.id}-dialog-title`">
        <header class="events-dialog__header">
          <div><span class="events-dialog__kicker">{{ text.kicker }}</span><h2 :id="`${text.id}-dialog-title`" class="events-dialog__title">{{ text.title }}</h2></div>
          <button :id="`${text.id}-close`" ref="closeBtn" class="events-dialog__close" type="button" :aria-label="text.close" @click="close"><CloseIcon /></button>
        </header>
        <EventList v-if="events.data.value" :events="events.data.value" variant="full" />
        <QueryState v-else :loading="!events.error.value" :error="events.error.value" @retry="events.refetch()" />
      </section>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
.events-dialog {
  position: absolute;
  inset: 0;
  z-index: 110;
  display: grid;
  place-items: center;
  padding: 22px;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity .18s, visibility 0s linear .18s;

  &--open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transition-delay: 0s;
  }

  &__shade {
    position: absolute;
    inset: 0;
    background: rgb(var(--slate-17-rgb) / .5);
    backdrop-filter: blur(2px);
  }

  &__panel {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: min(620px, 100%);
    max-height: min(580px, 95%);
    overflow: hidden;
    padding: 18px 23px;
    border-radius: 19px;
    background: var(--stage);
    box-shadow: 0 20px 65px rgb(var(--blue-12-rgb) / .39);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--slate-90);
  }

  &__kicker {
    color: var(--slate-47);
    font-size: 12px;
  }

  &__title {
    margin-top: 5px;
    font-size: 24px;
  }

  &__close {
    width: 38px;
    height: 38px;
    border: 0;
    border-radius: 11px;
    background: var(--mist);
    font-size: 26px;

    @include touch-target;
  }
}
</style>
