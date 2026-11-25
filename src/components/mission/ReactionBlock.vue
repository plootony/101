<script setup lang="ts">
// Блок «Реагирование»: вкладки и подвкладки. Используется в карточке и в журнале БВ.
// variant: dashboard — компактный вид в карточке БВ, journal — журнал БВ.
// Выбранные вкладки — v-model:pane / v-model:sub (без привязки — локальное состояние),
// поэтому развёрнутое окно (ReactionDialog) показывает и меняет те же вкладки, что и блок.
import { computed, ref } from 'vue';
import { reactionPanes, reactionSubtabs, reactionTableLabels, type ReactionPane, type ReactionSub } from '../../config/reaction';
import { useIncidentReaction } from '../../queries/incident';
import QueryState from '../common/QueryState.vue';
import { useTablist } from '../../composables/useTablist';
import DataTable, { type DataTableVariant } from './DataTable.vue';

export type ReactionBlockVariant = 'dashboard' | 'journal';

const props = withDefaults(
  defineProps<{
    idPrefix: string;
    variant?: ReactionBlockVariant;
    /** Блок показан в развёрнутом окне: кнопка работает как «свернуть». */
    expanded?: boolean;
  }>(),
  { variant: 'journal', expanded: false },
);
const emit = defineEmits<{ expand: []; collapse: [] }>();

const pane = defineModel<ReactionPane>('pane', { default: 'reaction' });
const sub = defineModel<ReactionSub>('sub', { default: 'tech' });
const toggleBtn = ref<HTMLButtonElement | null>(null);
defineExpose({ toggleBtn });
const onPaneKey = useTablist<ReactionPane>(() => reactionPanes.map(p => p.id), id => { pane.value = id; });
const onSubKey = useTablist<ReactionSub>(() => reactionSubtabs.map(s => s.id), id => { sub.value = id; });
const tableVariant = computed<DataTableVariant>(() => (props.variant === 'dashboard' ? 'compact' : 'regular'));

const reaction = useIncidentReaction();
/** Таблица открытого раздела; null — «Нет данных». */
const table = computed(() => reaction.data.value?.[pane.value === 'reaction' ? sub.value : pane.value] ?? null);
const tableLabel = computed(() => reactionTableLabels[pane.value === 'reaction' ? sub.value : pane.value]);
</script>

<template>
  <section class="reaction-block" :class="[`reaction-block--${variant}`, { 'reaction-block--expanded': expanded }]" aria-label="Реагирование боевого выезда">
    <!-- В tablist — только вкладки (требование ARIA); кнопка «развернуть» стоит рядом, вне списка. -->
    <div class="reaction-block__tabs">
      <div class="reaction-block__tablist" role="tablist" aria-label="Разделы реагирования">
        <button
          v-for="p in reactionPanes" :id="`${idPrefix}-pane-tab-${p.id}`" :key="p.id"
          class="reaction-block__tab" role="tab" type="button"
          :aria-selected="pane === p.id" :aria-controls="`${idPrefix}-pane-${p.id}`" :tabindex="pane === p.id ? 0 : -1"
          @click="pane = p.id" @keydown="onPaneKey($event, p.id)"
        >{{ p.label }}</button>
      </div>
      <button
        ref="toggleBtn"
        class="reaction-block__expand"
        type="button"
        :aria-label="expanded ? 'Свернуть блок «Реагирование»' : 'Развернуть блок «Реагирование»'"
        :title="expanded ? 'Свернуть' : 'Развернуть'"
        @click="expanded ? emit('collapse') : emit('expand')"
      >
        <svg v-if="expanded" aria-hidden="true" class="reaction-block__expand-icon" viewBox="0 0 24 24"><path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5M9 9 4 4m11 5 5-5M9 15l-5 5m11-5 5 5" /></svg>
        <svg v-else aria-hidden="true" class="reaction-block__expand-icon" viewBox="0 0 24 24"><path d="M9 4H4v5m11 11h5v-5M4 4l6 6m10 10-6-6M15 4h5v5M20 4l-6 6" /></svg>
      </button>
    </div>
    <div class="reaction-block__content">
      <div v-if="pane === 'reaction'" :id="`${idPrefix}-pane-reaction`" role="tabpanel" :aria-labelledby="`${idPrefix}-pane-tab-reaction`">
        <div class="reaction-block__subtabs" role="tablist" aria-label="Подразделы реагирования">
          <button
            v-for="s in reactionSubtabs" :id="`${idPrefix}-sub-tab-${s.id}`" :key="s.id"
            class="reaction-block__subtab" role="tab" type="button"
            :aria-selected="sub === s.id" :aria-controls="`${idPrefix}-sub-${s.id}`" :tabindex="sub === s.id ? 0 : -1"
            @click="sub = s.id" @keydown="onSubKey($event, s.id)"
          >{{ s.label }}</button>
        </div>
        <div :id="`${idPrefix}-sub-${sub}`" role="tabpanel" :aria-labelledby="`${idPrefix}-sub-tab-${sub}`">
          <QueryState v-if="!reaction.data.value" compact :loading="!reaction.error.value" :error="reaction.error.value" @retry="reaction.refetch()" />
          <div v-else-if="!table" class="reaction-block__empty">Нет данных</div>
          <DataTable v-else-if="sub === 'objects'" :data="table" :label="tableLabel" variant="objects" :col-widths="['27%']" :large="expanded" />
          <DataTable v-else :data="table" :label="tableLabel" :variant="tableVariant" :large="expanded" />
        </div>
      </div>
      <div v-else :id="`${idPrefix}-pane-${pane}`" role="tabpanel" :aria-labelledby="`${idPrefix}-pane-tab-${pane}`">
        <QueryState v-if="!reaction.data.value" compact :loading="!reaction.error.value" :error="reaction.error.value" @retry="reaction.refetch()" />
        <div v-else-if="!table" class="reaction-block__empty">Нет данных</div>
        <DataTable v-else :data="table" :label="tableLabel" :variant="tableVariant" :large="expanded" />
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.reaction-block {
  position: relative;
  min-width: 0;
  border-radius: 16px;

  &--journal {
    min-height: 200px;
    overflow: hidden;
    border: 1px solid rgb(var(--white-rgb) / .92);
    background: var(--mission-surface);
    box-shadow: var(--mission-shadow);
  }

  &--dashboard {
    min-height: 0;
    border: 1px solid var(--objects-border);
    background: linear-gradient(140deg, var(--white), var(--mist));
    box-shadow: 0 4px 12px rgb(var(--slate-31-rgb) / .11);
  }

  &__tabs {
    display: flex;
    align-items: stretch;
    gap: 4px;
    // Строка вкладок вмещает кнопку «на весь экран» с одинаковыми отступами сверху, снизу и справа.
    min-height: $expand-corner-space;
    padding: 0 $expand-corner-space 0 9px;
    border-bottom: 1px solid var(--objects-border);
  }

  &__tablist {
    display: flex;
    flex: 1 1 auto;
    align-items: stretch;
    gap: 4px;
    min-width: 0;
  }

  &--dashboard &__tabs { padding-left: 10px; }

  &__tab {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    padding: 0 5px;
    border: 0;
    background: transparent;
    color: var(--slate-45);
    font-size: 12px;
    font-weight: 550;
    white-space: nowrap;

    &[aria-selected='true'] {
      color: var(--ink);
      font-weight: 750;
    }

    &[aria-selected='true']::after {
      content: '';
      position: absolute;
      right: 5px;
      bottom: 0;
      left: 5px;
      height: 3px;
      border-radius: 3px 3px 0 0;
      background: var(--orange);
    }
  }

  &__tab:not([aria-selected='true']) {
    @include pressed {
      background: var(--registry-divider);
      color: var(--blue-32);
    }
  }

  &--dashboard &__tab { font-size: 14px; }

  &__expand {
    @include expand-button;
    @include expand-button-light;
    @include expand-button-corner;
  }

  // В развёрнутом окне блок заполняет окно, содержимое прокручивается.
  &--expanded {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  &--expanded &__content {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
  }

  &__expand-icon { @include expand-button-icon; }

  &__content { padding: 9px 12px 12px; }
  &--dashboard &__content { padding: 6px 10px 10px; }

  &__subtabs {
    display: flex;
    gap: 5px;
    min-width: 0;
    padding: 2px 1px 10px;
    overflow-x: auto;
    @include scrollbar-thin(var(--objects-border));
  }

  &--dashboard &__subtabs {
    gap: 2px;
    padding: 0 0 6px;
  }

  &__subtab {
    flex: 0 0 auto;
    min-height: 32px;
    padding: 7px 9px;
    border: 1px solid transparent;
    border-radius: 10px;
    background: transparent;
    color: var(--slate-47);
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;

    @include touch-target;

    &[aria-selected='true'] {
      border-color: var(--white);
      background: var(--white);
      color: var(--slate-17);
      font-weight: 750;
      box-shadow: 0 3px 11px rgb(var(--slate-31-rgb) / .13);
    }
  }

  &__subtab:not([aria-selected='true']) {
    @include pressed { background: var(--mist); }
  }

  &--dashboard &__subtab {
    min-height: 29px;
    padding: 4px 8px;
  }

  &__empty {
    display: grid;
    place-items: center;
    min-height: 92px;
    border: 1px solid var(--objects-border);
    border-radius: 12px;
    background: var(--stage);
    color: var(--muted);
    font-size: 13px;
  }

  &--dashboard &__empty { min-height: 78px; }

  // Развёрнутое окно: шрифты и отступы пропорционально крупнее (~1,33), под размер окна.
  &--expanded &__tabs { padding-left: 14px; }

  &--expanded &__tab {
    padding: 0 8px;
    font-size: 16px;

    &[aria-selected='true']::after {
      right: 8px;
      left: 8px;
      height: 4px;
    }
  }

  &--expanded &__content { padding: 12px 16px 16px; }

  &--expanded &__subtabs {
    gap: 7px;
    padding-bottom: 13px;
  }

  &--expanded &__subtab {
    min-height: 42px;
    padding: 9px 13px;
    border-radius: 13px;
    font-size: 14.5px;
  }

  &--expanded &__empty {
    min-height: 122px;
    font-size: 17px;
  }
}
</style>
