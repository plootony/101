import { onScopeDispose, readonly, ref } from 'vue';
import { onlineManager } from '@tanstack/vue-query';

/**
 * Есть ли сеть — по onlineManager Vue Query (тот же признак, по которому запросы встают на паузу).
 * Без сети запрос не падает с ошибкой, а ждёт связи: интерфейс должен говорить «нет связи», а не «загрузка».
 */
export function useOnline() {
  const online = ref(onlineManager.isOnline());
  const unsubscribe = onlineManager.subscribe(value => { online.value = value; });
  onScopeDispose(unsubscribe);
  return readonly(online);
}
