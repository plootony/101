<script setup lang="ts">
// Состояние запроса данных: загрузка или ошибка с повтором. Пустой список показывает сам раздел.
import { computed } from 'vue';
import { ApiError } from '../../api';
import { useOnline } from '../../composables/useOnline';

const props = withDefaults(defineProps<{ loading?: boolean; error?: unknown; compact?: boolean }>(), { loading: false, error: undefined, compact: false });
const emit = defineEmits<{ retry: [] }>();
// Без сети Vue Query ставит запрос на паузу (не ошибка): вместо бесконечной «Загрузки…» — «Нет связи».
const online = useOnline();

const message = computed(() => {
  const e = props.error;
  if (!e) return '';
  if (e instanceof ApiError && e.status === 0) return 'Нет связи с сервером. Проверьте подключение.';
  return 'Не удалось загрузить данные.';
});
</script>

<template>
  <div v-if="error" class="query-state query-state--error" :class="{ 'query-state--compact': compact }" role="alert">
    <span class="query-state__text">{{ message }}</span>
    <button class="query-state__retry" type="button" @click="emit('retry')">Повторить</button>
  </div>
  <div v-else-if="loading && !online" class="query-state query-state--error" :class="{ 'query-state--compact': compact }" role="alert">
    <span class="query-state__text">Нет связи с сервером. Данные загрузятся, когда сеть появится.</span>
  </div>
  <div v-else-if="loading" class="query-state" :class="{ 'query-state--compact': compact }" aria-busy="true" role="status">
    <span class="query-state__spinner" aria-hidden="true" />
    <span class="query-state__text">Загрузка…</span>
  </div>
</template>

<style lang="scss" scoped>
.query-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 160px;
  padding: 16px;
  color: var(--slate-47);
  font-size: 16px;
  line-height: 1.4;
  text-align: center;

  &--compact {
    flex-direction: row;
    min-height: 64px;
    font-size: 14px;
  }

  &--error { color: var(--red-32); }

  &__spinner {
    width: 28px;
    height: 28px;
    border: 3px solid var(--slate-90);
    border-top-color: var(--orange-action);
    border-radius: 50%;
    animation: query-state-spin .8s linear infinite;
  }

  &--compact &__spinner {
    width: 18px;
    height: 18px;
    border-width: 2px;
  }

  &__retry {
    min-height: 44px;
    padding: 0 20px;
    border: 1px solid var(--slate-90);
    border-radius: 12px;
    background: var(--white);
    color: var(--slate-20);
    font-size: 15px;
    font-weight: 600;

    @include pressed { background: var(--orange-96); }

    &:focus-visible { @include focus-ring; }
  }
}

@keyframes query-state-spin { to { transform: rotate(360deg); } }
</style>
