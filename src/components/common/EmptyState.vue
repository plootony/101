<script setup lang="ts">
// Пустое состояние «Нет данных» с иллюстрацией документа.
// clip — скрепка (вкладка «Вложения»); size — высота области: compact под таблицей истории, large на полном экране.
withDefaults(defineProps<{ clip?: boolean; size?: 'compact' | 'default' | 'large' }>(), { clip: false, size: 'default' });
const gid = `objects-doc-gradient-${Math.random().toString(36).slice(2, 8)}`;
</script>

<template>
  <div
    class="empty-state"
    :class="{ 'empty-state--compact': size === 'compact', 'empty-state--clip': clip, 'empty-state--large': size === 'large' }"
  >
    <svg class="empty-state__icon" aria-hidden="true" viewBox="0 0 120 120">
      <defs><linearGradient :id="gid" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#eff6ff" /><stop offset="1" stop-color="#dfe9f7" /></linearGradient></defs>
      <path d="M26 9h55l22 23v74a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8V17a8 8 0 0 1 8-8Z" :fill="`url(#${gid})`" stroke="#cad9ed" stroke-width="2.6" />
      <path d="M81 9v24h22" fill="#b7cce4" stroke="#aec4dc" stroke-width="2" />
      <path d="M37 51h43M37 65h36M37 79h33" fill="none" stroke="#c8d7ea" stroke-linecap="round" stroke-width="3" />
      <path v-if="clip" d="m84 97 16-18a9 9 0 0 1 14 12l-20 23a13 13 0 0 1-19-18l18-20" fill="none" stroke="#5d7498" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" />
    </svg>
    <span>Нет данных</span>
  </div>
</template>

<style lang="scss" scoped>
// Порядок модификаторов важен: large перекрывает min-height у clip.
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 232px;
  color: var(--mission-subtle);
  font-size: 18px;
  line-height: 1.4;

  &--compact { min-height: 215px; }

  &--clip {
    min-height: 100%;
    padding-bottom: 8px;
  }

  &--large { min-height: 290px; }

  &__icon {
    width: 110px;
    height: 110px;
  }

  &--large &__icon {
    width: 117px;
    height: 117px;
  }
}
</style>
