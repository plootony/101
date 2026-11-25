<script setup lang="ts">
// Развёрнутый блок «Реагирование»: тот же блок крупно, в окне поверх экрана.
// Вкладки общие с блоком на странице (v-model:pane / v-model:sub у родителя).
import { nextTick, ref, toRef, watch } from 'vue';
import type { ReactionPane, ReactionSub } from '../../config/reaction';
import { useOverlay } from '../../composables/useOverlay';
import ReactionBlock from './ReactionBlock.vue';

const props = defineProps<{ open: boolean; idPrefix: string; returnFocus: HTMLElement | null }>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();
const pane = defineModel<ReactionPane>('pane', { required: true });
const sub = defineModel<ReactionSub>('sub', { required: true });

const block = ref<InstanceType<typeof ReactionBlock> | null>(null);

function close() {
  emit('update:open', false);
  nextTick(() => props.returnFocus?.focus({ preventScroll: true }));
}
useOverlay(toRef(props, 'open'), close);
// Фокус — на кнопку «свернуть»: с неё же окно и закрывается.
watch(() => props.open, v => { if (v) nextTick(() => block.value?.toggleBtn?.focus({ preventScroll: true })); });
</script>

<template>
  <Teleport defer to="#registry">
    <div class="reaction-dialog" :class="{ 'reaction-dialog--open': open }" :aria-hidden="!open" :inert="open ? undefined : true" role="presentation">
      <div class="reaction-dialog__shade" @click="close" />
      <section class="reaction-dialog__panel" role="dialog" aria-modal="true" aria-label="Реагирование боевого выезда — развёрнуто">
        <ReactionBlock
          v-if="open"
          ref="block"
          v-model:pane="pane"
          v-model:sub="sub"
          class="reaction-dialog__block"
          :id-prefix="idPrefix"
          variant="journal"
          expanded
          @collapse="close"
        />
      </section>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
// Оверлей — как у остальных окон рабочего экрана (EventsDialog, MissionMapDialog).
.reaction-dialog {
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
    width: min(1160px, 100%);
    height: min(620px, 100%);
    border-radius: 19px;
    background: var(--stage);
    box-shadow: 0 20px 65px rgb(var(--blue-12-rgb) / .39);
  }

  &__block {
    flex: 1 1 auto;
    min-width: 0;
  }
}
</style>
