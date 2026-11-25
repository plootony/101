<script setup lang="ts">
// Выпадающий фильтр реестра (listbox с клавиатурой, как в прототипе).
import { nextTick, ref } from 'vue';
import { useOverlay } from '../../composables/useOverlay';
import { useClickOutside } from '../../composables/useClickOutside';

const props = defineProps<{
  name: string;
  label: string;
  options: [value: string, label: string][];
  modelValue: string;
  touched: boolean;
  chevron?: boolean;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const open = ref(false);
const root = ref<HTMLElement | null>(null);
const list = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);

function close(restoreFocus = false) {
  open.value = false;
  if (restoreFocus) trigger.value?.focus({ preventScroll: true });
}
useOverlay(open, () => close());
useClickOutside(root, () => open.value, () => close());

function focusOption(which: 'selected' | 'first' | 'last') {
  nextTick(() => {
    const options = [...(list.value?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const target = which === 'first' ? options[0] : which === 'last' ? options.at(-1)
      : options.find(o => o.dataset.value === props.modelValue);
    (target ?? options[0])?.focus({ preventScroll: true });
  });
}
function openList(which: 'selected' | 'first' | 'last' = 'selected') {
  open.value = true;
  focusOption(which);
}
function toggle() { if (open.value) close(true); else openList(); }
function choose(value: string) {
  emit('update:modelValue', value);
  close(true);
}
function onTriggerKey(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    openList(event.key === 'ArrowUp' ? 'last' : 'first');
  }
}
function onListKey(event: KeyboardEvent) {
  const options = [...(list.value?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
  const i = options.indexOf(document.activeElement as HTMLElement);
  let next = i;
  if (event.key === 'ArrowDown') next = (i + 1) % options.length;
  else if (event.key === 'ArrowUp') next = (i - 1 + options.length) % options.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = options.length - 1;
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (i >= 0) choose(options[i].dataset.value!);
    return;
  } else if (event.key === 'Tab') { close(); return; }
  else return;
  event.preventDefault();
  options[next]?.focus({ preventScroll: true });
}
const current = () => props.options.find(([v]) => v === props.modelValue)?.[1] ?? props.label;
</script>

<template>
  <div ref="root" class="filter-dropdown">
    <button
      :id="`${name}-trigger`"
      ref="trigger"
      class="filter-dropdown__trigger"
      :class="{ 'filter-dropdown__trigger--chosen': touched }"
      type="button"
      aria-haspopup="listbox"
      :aria-controls="`${name}-list`"
      :aria-expanded="open"
      @click="toggle"
      @keydown="onTriggerKey"
    >
      <span class="filter-dropdown__label" :title="touched ? current() : undefined">{{ touched ? current() : label }}</span>
      <svg v-if="chevron" class="filter-dropdown__chevron" aria-hidden="true" viewBox="0 0 16 16"><path d="m3.5 6 4.5 4.5L12.5 6" /></svg>
    </button>
    <div v-show="open" :id="`${name}-list`" ref="list" class="filter-dropdown__popover" role="listbox" :aria-label="label" @keydown="onListKey">
      <button
        v-for="[value, text] in options"
        :key="value"
        class="filter-dropdown__option"
        type="button"
        role="option"
        tabindex="-1"
        :data-value="value"
        :aria-selected="value === modelValue"
        @click="choose(value)"
      >{{ text }}</button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
// Ширину и место в ряду задаёт родитель (класс на корне компонента).
.filter-dropdown {
  position: relative;

  &__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    height: 40px;
    padding: 0 15px;
    border: 1px solid var(--stage);
    border-radius: 13px;
    background: var(--white);
    box-shadow: var(--registry-shadow);
    color: var(--registry-muted);
    font-size: 14px;
    text-align: left;

    @include touch-target;

    @include pressed { background: var(--orange-99); }

    &--chosen {
      color: var(--ink);
      font-weight: 600;
    }
  }

  // Длинное значение (например, тип объекта в 80 знаков) — в одну строку с многоточием;
  // полный текст — в подсказке и в списке.
  &__label {
    min-width: 0;
    // Обрезаем только по горизонтали: hidden срезал бы и нижние выносные элементы букв (р, д, у).
    overflow-x: clip;
    overflow-y: visible;
    // Запас под сглаживание крайних букв, чтобы обрезка не съедала их пиксели; на раскладку не влияет.
    margin-inline: -2px;
    padding-inline: 2px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__chevron {
    flex: 0 0 15px;
    width: 15px;
    height: 15px;
    fill: none;
    stroke: var(--muted);
    stroke-width: 2.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &__popover {
    position: absolute;
    top: 47px;
    left: 0;
    z-index: 20;
    width: max-content;
    min-width: 100%;
    max-width: 330px;
    max-height: 250px;
    overflow: auto;
    padding: 6px;
    border: 1px solid var(--objects-border);
    border-radius: 14px;
    background: var(--white);
    box-shadow: 0 16px 35px rgb(var(--slate-20-rgb) / .17);
  }

  &__option {
    display: block;
    width: 100%;
    padding: 11px 12px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    font-size: 14px;
    text-align: left;
    // Короткие значения — в одну строку; длинные переносятся в пределах max-width списка.
    overflow-wrap: anywhere;

    @include pressed { background: var(--orange-96); }

    &:focus-visible,
    &[aria-selected='true'] { background: var(--orange-96); }
  }
}
</style>
