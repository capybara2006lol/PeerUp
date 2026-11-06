import { useLayoutEffect, useRef } from 'react';

export function MenuDialog({onClose, children}) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    const opener = document.querySelector('.top-menu-toggle');
    dialog.showModal();
    dialog.querySelector('.drawer-heading button[aria-label]')?.focus();
    return () => { dialog.close(); opener?.focus(); };
  }, []);
  function loop(event) {
    if (event.key !== 'Tab') return;
    const items = [...ref.current.querySelectorAll('a[href], button, select')].filter(el => el.offsetWidth && !el.disabled);
    const first = items[0], last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  return <dialog ref={ref} id="peerup-top-menu" className="top-menu" aria-label="Все разделы"
    onCancel={e => { e.preventDefault(); onClose(); }} onKeyDown={loop}
    onClick={e => { if (e.target === ref.current) {
      const bounds = ref.current.getBoundingClientRect();
      if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) onClose();
    } }}>{children}</dialog>;
}
