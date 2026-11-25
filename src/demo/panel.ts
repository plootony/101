// Монтирование панели сценариев. Вызывается из main.ts только в демо-сборке.
import { createApp } from 'vue';
import { VueQueryPlugin, type QueryClient } from '@tanstack/vue-query';
import DemoPanel from './DemoPanel.vue';

export function mountDemoPanel(queryClient: QueryClient) {
  const host = document.createElement('div');
  host.id = 'demo-panel-root';
  document.body.append(host);
  createApp(DemoPanel).use(VueQueryPlugin, { queryClient }).mount(host);
}
