export function migrateLegacyRoute() {
  const path = location.hash.slice(1);
  if (/^\/(?!\/)[^\\?#]*$/.test(path)) location.replace(path);
}

export function routeNow() {
  return location.pathname.replace(/\/+$/, '') || '/';
}

export function go(path) {
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin) return;
  if (/^\/(?:$|topics$|knowledge$|subjects\/|books$|book\/|mentors(?:\/|$)|section\/|chapter\/)/.test(url.pathname)) {
    location.assign(url);
    return;
  }
  history.pushState(null, '', url);
  dispatchEvent(new Event('popstate'));
  window.scrollTo(0, 0);
}
