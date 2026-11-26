import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import './styles/main.scss';
import App from './App.vue';
import { initApi } from './api';
import { queryClient } from './queries/client';
import { installAppErrorHandler, installWindowErrorHandlers, showFatalError } from './services/errors';

installWindowErrorHandlers();

// Все начертания Inter — сразу при запуске. Иначе браузер запрашивает начертание, только когда на экране появится
// текст этой толщины: на медленной сети данные успевают отрисоваться запасным шрифтом и перерисовываются позже.
void Promise.all([400, 500, 600, 700, 800].map(w => document.fonts.load(`${w} 16px Inter`, 'Аa'))).catch(() => {});

const root = document.getElementById('app')!;
try {
  await initApi();
  const app = createApp(App);
  installAppErrorHandler(app);
  app.use(createPinia()).use(VueQueryPlugin, { queryClient }).mount(root);
} catch (error) {
  showFatalError(root, error);
}

// Панель сценариев — только в демо-сборке: в сборке с VITE_DATA_SOURCE=api ветка выбрасывается целиком.
if (import.meta.env.VITE_DATA_SOURCE === 'demo') {
  const { mountDemoPanel } = await import('./demo/panel');
  mountDemoPanel(queryClient);
}
