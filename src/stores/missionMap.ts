import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { RADIUS_COLORS, type MissionRadius } from '../config/map';
import { useActiveIncident, useIncidentWater } from '../queries/incident';
import type { LatLng } from '../types';
import { distanceM } from '../utils/geo';

/**
 * Общее состояние мини-карты и расширенной карты боевого выезда: радиус, выбранный водоисточник,
 * открыт ли диалог. Место ЧС и водоисточники — из запросов выезда.
 * Маршрут строит навигатор по выбору пользователя (services/navigator.ts), в приложении его нет.
 */
export const useMissionMapStore = defineStore('missionMap', () => {
  const incident = useActiveIncident();
  const water = useIncidentWater();

  const incidentAt = computed<LatLng | null>(() => incident.data.value?.location ?? null);
  const waterError = computed(() => water.error.value);
  /** Водоисточники ещё не пришли (идёт загрузка или запрос ждёт сети). */
  const waterLoading = computed(() => Boolean(incidentAt.value) && !water.data.value && !water.error.value);
  function refetchWater() { void water.refetch(); }

  const radius = ref<MissionRadius>(1500);
  /**
   * Водоисточники внутри выбранного радиуса. Бэкенд отдаёт их один раз в наибольшем радиусе
   * (config/map.ts), а кнопки 500 / 1000 / 1500 м отсекают лишние на месте — без нового запроса.
   */
  const waterObjects = computed(() => {
    const at = incidentAt.value;
    const list = water.data.value ?? [];
    return at ? list.filter(o => distanceM(at, [o.lat, o.lng]) <= radius.value) : list;
  });
  const activeId = ref<string | null>(null);
  const dialogOpen = ref(false);
  const active = computed(() => waterObjects.value.find(o => o.id === activeId.value) ?? null);
  // Радиус уменьшили и выбранный водоисточник оказался за кругом — карточка закрывается.
  watch(waterObjects, list => {
    if (activeId.value && !list.some(o => o.id === activeId.value)) activeId.value = null;
  });
  const radiusColors = computed(() => RADIUS_COLORS[radius.value]);

  // Другой выезд или выход из сессии (данные выезда очищены): карта начинает с чистого листа.
  let autoSelectedFor: string | null = null;
  watch(() => incident.data.value?.id ?? null, (id, old) => {
    if (id === old) return;
    activeId.value = null;
    autoSelectedFor = null;
    radius.value = 1500;
    dialogOpen.value = false;
  }, { flush: 'sync' });

  // При первом получении водоисточников выезда выбран ближайший к месту ЧС: его карточка сразу под рукой.
  watch([waterObjects, incidentAt], ([list, at]) => {
    const id = incident.data.value?.id ?? null;
    if (!at || !list.length || autoSelectedFor === id) return;
    autoSelectedFor = id;
    activeId.value = list.reduce((best, o) => (distanceM(at, [o.lat, o.lng]) < distanceM(at, [best.lat, best.lng]) ? o : best)).id;
  }, { immediate: true });

  return {
    incidentAt, waterObjects, waterError, waterLoading, refetchWater,
    radius, activeId, dialogOpen, active, radiusColors,
  };
});
