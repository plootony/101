<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { useAppStore } from './stores/app';
import { useSessionStore } from './stores/session';
import { exposeHostBridge } from './services/hostBridge';
import DeviceCanvas from './components/layout/DeviceCanvas.vue';
import RotateNotice from './components/layout/RotateNotice.vue';
import SvgSymbols from './components/layout/SvgSymbols.vue';
import StartScreen from './components/screens/StartScreen.vue';
import WorkspaceScreen from './components/screens/WorkspaceScreen.vue';

const app = useAppStore();
const session = useSessionStore();

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && !event.repeat) {
    event.preventDefault();
    app.back();
  }
}

onMounted(() => {
  app.syncFromHash();
  window.addEventListener('popstate', app.syncFromHash);
  window.addEventListener('hashchange', app.syncFromHash);
  document.addEventListener('keydown', onKeydown);
  // Системная «Назад» из нативной оболочки WebView (см. docs/WEBVIEW.md).
  exposeHostBridge({ back: () => app.back() });
  // Восстановить сессию или завершить вход, если вернулись из ЕСИА.
  void session.bootstrap();
});
onBeforeUnmount(() => {
  window.removeEventListener('popstate', app.syncFromHash);
  window.removeEventListener('hashchange', app.syncFromHash);
  document.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <SvgSymbols />
  <DeviceCanvas>
    <StartScreen />
    <WorkspaceScreen />
  </DeviceCanvas>
  <RotateNotice />
</template>
