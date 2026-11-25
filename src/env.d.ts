/// <reference types="vite/client" />
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}
interface ImportMetaEnv {
  /** Источник данных: api — бэкенд, demo — демо-данные. Всегда задан: значение подставляет vite.config.ts. */
  readonly VITE_DATA_SOURCE: 'api' | 'demo';
  /** Базовый адрес API бэкенда, по умолчанию /api. */
  readonly VITE_API_URL?: string;
}
