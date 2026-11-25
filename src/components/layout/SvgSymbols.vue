<template>
  <svg aria-hidden="true" class="svg-symbols" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="shield-fill" gradientUnits="objectBoundingBox" x2=".8" y2="1">
        <stop stop-color="#ff971c" /><stop offset=".5" stop-color="#ed570c" /><stop offset="1" stop-color="#aa2914" />
      </linearGradient>
      <symbol id="shield" viewBox="0 0 112 122">
        <path d="M27 52C-9 82 6 105 59 96 22 98 5 85 27 52Zm74 12c13 19-10 40-55 45 39 1 70-17 55-45Z" fill="#ff971c" />
        <path d="M57 5 99 23 96 61Q92 91 56 116 20 94 17 61L15 24Z" fill="url(#shield-fill)" stroke="#ffad47" stroke-width="4" />
        <path d="M57 15c3 11 13 13 9 23-1 4-4 6-8 7 3-5 0-8-3-12 0 6-5 7-4 12-11-6-6-15 0-20-1 5 1 6 2 7 4-7 5-11 4-17Z" fill="white" />
        <text fill="white" font-family="Inter,system-ui,sans-serif" font-size="29" font-weight="800" text-anchor="middle" x="56" y="72">101</text>
        <path d="m56 78 3 10 6-3-3 8 7 1-10 4-3 12-3-12-10-4 7-1-3-8 6 3Z" fill="white" />
      </symbol>
    </defs>
  </svg>
</template>

<style lang="scss" scoped>
// Спрайт: символы подключаются через <use href="#...">.
.svg-symbols {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
}
</style>
