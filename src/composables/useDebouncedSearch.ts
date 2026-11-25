import { onBeforeUnmount, ref, watch } from 'vue';

/**
 * Поиск в реестре: `input` — то, что в поле, `term` — то, что уходит в запрос,
 * после паузы в наборе. `reset()` очищает оба сразу и отменяет отложенное обновление.
 * Поле связываем через `:value` + `@input="onInput"`, а не v-model: v-model ждёт конца IME-ввода,
 * а клавиатура Android (Gboard) набирает так каждое слово — поиск шёл бы только после пробела.
 * `submit()` — кнопка «Найти» на экранной клавиатуре (Enter): ищет сразу и убирает фокус с поля,
 * чтобы клавиатура закрылась и не загораживала таблицу (в WebView иначе только системной «Назад»).
 */
export function useDebouncedSearch(delayMs = 250) {
  const input = ref('');
  const term = ref('');
  let timer: number | undefined;

  watch(input, value => {
    clearTimeout(timer);
    timer = window.setTimeout(() => { term.value = value.trim(); }, delayMs);
  });

  function reset() {
    clearTimeout(timer);
    input.value = '';
    term.value = '';
  }

  function onInput(event: Event) {
    input.value = (event.target as HTMLInputElement).value;
  }

  // preventDefault не зовём: поле не в форме, а отмена Enter во время IME-ввода может сорвать ввод слова.
  function submit(event: KeyboardEvent) {
    clearTimeout(timer);
    input.value = (event.target as HTMLInputElement).value;
    term.value = input.value.trim();
    (event.target as HTMLElement).blur();
  }

  onBeforeUnmount(() => clearTimeout(timer));
  return { input, term, reset, submit, onInput };
}
