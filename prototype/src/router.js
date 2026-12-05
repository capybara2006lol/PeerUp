export function migrateLegacyRoute() {
  const path = location.hash.slice(1);
  if (/^\/(?!\/)[^\\?#]*$/.test(path)) history.replaceState(history.state, '', path);
}

export function routeNow() {
  return location.pathname.replace(/\/+$/, '') || '/';
}

const entryId = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);

export function go(path) {
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin) return;
  if (url.href === location.href) return;
  history.pushState({peerupEntry: entryId()}, '', url);
  dispatchEvent(new Event('peerup:navigate'));
}

// HTML examples, files, external links and modified clicks keep native navigation.
const appPath = /^\/(?:$|(?:topics|knowledge|subjects|books?|mentors?|section|chapter|help|settings|notifications|profile|ask(?:-topic)?|my-questions|question|goals|admin|book-lesson|lesson|login|register|forgot-password|reset-password)(?:\/|$))/;
const positions = new Map();
let pending;

export function listenForNavigation(onRoute) {
  let currentPath = routeNow();
  let entry = history.state?.peerupEntry ?? entryId();
  history.replaceState({...history.state, peerupEntry: entry}, '');
  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  function change() {
    migrateLegacyRoute();
    const path = routeNow();
    if (path === currentPath) return;
    if (!pending) positions.set(entry, {top: window.scrollY, link: document.activeElement?.closest('main a')?.getAttribute('href')});
    entry = history.state?.peerupEntry ?? entryId();
    currentPath = path;
    pending = {path, ...positions.get(entry)};
    onRoute(path);
  }
  function follow(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.hash || /\.[a-z][\w-]*$/i.test(url.pathname) || !appPath.test(url.pathname)) return;
    event.preventDefault();
    go(url);
  }
  document.addEventListener('click', follow);
  for (const name of ['popstate', 'hashchange', 'peerup:navigate']) window.addEventListener(name, change);
  return () => {
    document.removeEventListener('click', follow);
    for (const name of ['popstate', 'hashchange', 'peerup:navigate']) window.removeEventListener(name, change);
    history.scrollRestoration = restoration;
  };
}

export function focusRoute(element, path) {
  if (pending?.path !== path) return;
  const {top = 0, link} = pending;
  pending = null;
  const target = link && element.querySelector(`a[href="${CSS.escape(link)}"]`);
  (target || element).focus({preventScroll:true});
  window.scrollTo({top, behavior:'instant'});
}
