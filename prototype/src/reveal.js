// Callback ref shared by sections, including cards mounted after an API response.
let observer;

export function revealOnScroll(element) {
  if (!element || !('IntersectionObserver' in window)) return;

  observer ??= new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (isIntersecting) {
        // Animate a block approaching an edge. Show it immediately after a
        // jump to the middle of a page or when restoring the scroll position.
        const nearEdge = boundingClientRect.top >= window.innerHeight - 96 ||
          boundingClientRect.bottom <= 96;
        if (target.dataset.reveal === 'waiting' && nearEdge) {
          target.dataset.reveal = 'entering';
        } else {
          delete target.dataset.reveal;
        }
        observer.unobserve(target);
      } else {
        target.dataset.reveal = 'waiting';
      }
    }
  }, { rootMargin: '64px 0px' });

  observer.observe(element);
  return () => {
    observer.unobserve(element);
    delete element.dataset.reveal;
  };
}
