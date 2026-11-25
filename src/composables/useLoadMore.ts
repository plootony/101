import { onBeforeUnmount, watch, type Ref } from 'vue';

/**
 * Подгрузка следующей страницы, когда элемент-метка в конце списка подходит к краю видимой области.
 * IntersectionObserver учитывает обрезку прокручиваемыми предками, поэтому корень не нужен.
 */
export function useLoadMore(target: Ref<HTMLElement | null>, canLoad: () => boolean, load: () => void) {
  let observer: IntersectionObserver | null = null;
  watch(target, el => {
    observer?.disconnect();
    if (!el) return;
    observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting) && canLoad()) load();
    }, { rootMargin: '300px 0px' });
    observer.observe(el);
  }, { immediate: true, flush: 'post' });
  onBeforeUnmount(() => observer?.disconnect());
}
