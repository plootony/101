// Источник данных приложения. Выбирается при сборке переменной VITE_DATA_SOURCE:
//   api  — бэкенд (VITE_API_URL); по умолчанию в сборке (yarn build);
//   demo — демо-данные (src/demo); по умолчанию на dev-сервере, в сборке — только явно (yarn build:demo).
// Значение проверяет и подставляет vite.config.ts. В сборке с api демо-модуль не попадает в бандл:
// условие вычисляется при сборке, и ветка с динамическим импортом выбрасывается.
import type { Api } from './contract';
import { httpApi } from './httpApi';

export type { Api } from './contract';
export { ApiError } from './http';

let current: Api | null = null;

/** Подключённый источник. Доступен после initApi() (вызывается в main.ts до монтирования). */
export function api(): Api {
  if (!current) throw new Error('API не инициализирован: вызовите initApi() до монтирования приложения');
  return current;
}

export async function initApi(): Promise<void> {
  if (import.meta.env.VITE_DATA_SOURCE === 'demo') {
    const { demoApi } = await import('../demo/server');
    current = demoApi;
  } else {
    current = httpApi;
  }
}
