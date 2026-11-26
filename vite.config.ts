import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

const DATA_SOURCES = ['api', 'demo'] as const;

/**
 * Источник данных (src/api/index.ts). Явно — VITE_DATA_SOURCE или режим `--mode demo`.
 * Без явного значения dev-сервер работает на демо-данных, а сборка — на бэкенде: забытая переменная
 * не должна давать демо-сборку с ненастоящим входом. Неизвестное значение — ошибка сборки.
 */
function resolveDataSource(command: 'serve' | 'build', mode: string): (typeof DATA_SOURCES)[number] {
  const raw = loadEnv(mode, process.cwd(), 'VITE_').VITE_DATA_SOURCE?.trim();
  if (mode === 'demo') {
    if (raw && raw !== 'demo') throw new Error(`--mode demo, но VITE_DATA_SOURCE=${raw}`);
    return 'demo';
  }
  if (!raw) return command === 'serve' ? 'demo' : 'api';
  if (!(DATA_SOURCES as readonly string[]).includes(raw)) {
    throw new Error(`VITE_DATA_SOURCE=${raw}: допустимо ${DATA_SOURCES.join(' или ')}`);
  }
  return raw as (typeof DATA_SOURCES)[number];
}

export default defineConfig(({ command, mode }) => {
  // Переменные из process.env важнее .env-файлов: так итоговое значение видит import.meta.env.
  process.env.VITE_DATA_SOURCE = resolveDataSource(command, mode);
  return {
    plugins: [vue()],
    base: './',
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        // Файлы шрифта Inter из пакета @fontsource/inter (подключаются в styles/base/_fonts.scss).
        '@inter-files': fileURLToPath(new URL('./node_modules/@fontsource/inter/files', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          // Компилятор — sass-embedded (современный API, в Vite 7+ единственный). Примеси и функции
          // доступны в каждом <style lang="scss">.
          additionalData: '@use "@/styles/abstracts" as *;\n',
        },
      },
    },
    build: {
      // Android 14 WebView — современный Chromium.
      target: 'es2022',
      cssTarget: 'chrome110',
    },
  };
});
