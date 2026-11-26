<script setup lang="ts">
// Панель сценариев демо-сборки: что «отвечает бэкенд» и какая сеть. Приложение узнаёт о смене режима так же,
// как в бою, — очередным запросом (здесь запросы перезапускаются сразу). В продовую сборку панель не попадает.
import { ref } from 'vue';
import { onlineManager, useQueryClient } from '@tanstack/vue-query';
import { demoState, setScenario, type DemoNetwork, type DemoScenario } from './server';

const queryClient = useQueryClient();
const open = ref(false);

const scenarios: { id: DemoScenario; label: string }[] = [
  { id: 'incident', label: 'Активный выезд' },
  { id: 'normal', label: 'Штатный режим (выезда нет)' },
];
const networks: { id: DemoNetwork; label: string }[] = [
  { id: 'normal', label: 'Норма' },
  { id: 'slow', label: 'Долгая загрузка (6 с)' },
  { id: 'offline', label: 'Нет сети' },
];

function pickScenario(id: DemoScenario) {
  setScenario(id);
  void queryClient.invalidateQueries();
}

/**
 * Сессия. В бою её даёт оболочка APK (cookie сайта). «Истекла» — запросы отвечают 401, приложение
 * просит оболочку войти заново (в браузере показывает «Сессия завершена»). «Есть» — как будто APK
 * вошёл снова и заново открыл страницу.
 */
function pickSession(active: boolean) {
  if (active) { demoState.loggedIn = true; location.reload(); return; }
  demoState.loggedIn = false;
  void queryClient.invalidateQueries();
}

/**
 * Сеть. «Нет сети» сообщает приложению то же, что браузер при обрыве (onlineManager → offline): запросы встают
 * на паузу, блоки показывают «Нет связи», карты — схему. Загруженные данные сбрасываются, иначе на экране
 * остались бы старые данные и заглушек было бы не видно — так каждый блок проверяется «с нуля».
 * При возврате к норме приостановленные запросы продолжаются сами.
 */
function pickNetwork(id: DemoNetwork) {
  demoState.network = id;
  onlineManager.setOnline(id !== 'offline');
  if (id !== 'normal') void queryClient.resetQueries();
}
</script>

<template>
  <div class="demo-panel" :class="{ 'demo-panel--open': open }">
    <button class="demo-panel__toggle" type="button" :aria-expanded="open" aria-controls="demo-panel-body" @click="open = !open">Демо</button>
    <div v-show="open" id="demo-panel-body" class="demo-panel__body" role="group" aria-label="Сценарии демо-сборки">
      <fieldset class="demo-panel__group">
        <legend class="demo-panel__legend">Ответ бэкенда</legend>
        <label v-for="s in scenarios" :key="s.id" class="demo-panel__option">
          <input type="radio" name="demo-scenario" :value="s.id" :checked="demoState.scenario === s.id" :data-scenario="s.id" @change="pickScenario(s.id)" />
          {{ s.label }}
        </label>
      </fieldset>
      <fieldset class="demo-panel__group">
        <legend class="demo-panel__legend">Сессия (cookie от APK)</legend>
        <label class="demo-panel__option">
          <input type="radio" name="demo-session" :checked="demoState.loggedIn" data-session="active" @change="pickSession(true)" />
          Есть
        </label>
        <label class="demo-panel__option">
          <input type="radio" name="demo-session" :checked="!demoState.loggedIn" data-session="expired" @change="pickSession(false)" />
          Истекла (ответ 401)
        </label>
      </fieldset>
      <fieldset class="demo-panel__group">
        <legend class="demo-panel__legend">Сеть</legend>
        <label v-for="n in networks" :key="n.id" class="demo-panel__option">
          <input type="radio" name="demo-network" :value="n.id" :checked="demoState.network === n.id" :data-network="n.id" @change="pickNetwork(n.id)" />
          {{ n.label }}
        </label>
      </fieldset>
    </div>
  </div>
</template>

<style lang="scss" scoped>
// Служебная панель поверх приложения (вне масштабируемого холста), в левом нижнем углу.
.demo-panel {
  position: fixed;
  bottom: 8px;
  left: 8px;
  z-index: 10000;
  display: flex;
  flex-direction: column-reverse;
  align-items: flex-start;
  gap: 6px;
  font: 500 14px/1.3 Inter, system-ui, sans-serif;

  &__toggle {
    min-width: 44px;
    min-height: 44px;
    padding: 0 12px;
    border: 1px dashed var(--violet-48);
    border-radius: 22px;
    background: rgb(var(--violet-95-rgb) / .85);
    color: var(--violet-30);
    font: inherit;
    font-weight: 700;
    opacity: .55;
  }

  &--open &__toggle { opacity: 1; }

  &__body {
    display: grid;
    gap: 10px;
    width: 240px;
    padding: 12px 14px;
    border: 1px dashed var(--violet-48);
    border-radius: 12px;
    background: var(--slate-98);
    box-shadow: 0 8px 24px rgb(var(--violet-14-rgb) / .3);
    color: var(--violet-14);
  }

  &__group {
    display: grid;
    gap: 2px;
    margin: 0;
    padding: 0;
    border: 0;
  }

  &__legend {
    margin-bottom: 4px;
    color: var(--violet-43);
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
  }

  &__option {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 34px;
  }
}
</style>
